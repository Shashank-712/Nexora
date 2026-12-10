
import hashlib
import uuid
from pathlib import Path

from fastapi import UploadFile

from app.core.config import settings

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt", ".md"}

ALLOWED_CONTENT_TYPES = {
    ".pdf": {"application/pdf"},
    ".docx": {
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/zip",
    },
    ".txt": {"text/plain"},
    ".md": {"text/markdown", "text/plain"},
}

CHUNK_SIZE = 1024 * 1024


class DocumentStorageError(Exception):
    """Raised when document storage or validation fails."""


async def store_document(
    upload: UploadFile,
    project_id: int,
) -> tuple[str, int, str]:
    original_filename = Path(upload.filename or "").name
    extension = Path(original_filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise DocumentStorageError("Unsupported file extension.")

    if upload.content_type not in ALLOWED_CONTENT_TYPES[extension]:
        raise DocumentStorageError("File content type does not match its extension.")

    storage_key = f"{project_id}/{uuid.uuid4().hex}{extension}"
    storage_root = Path(settings.DOCUMENT_STORAGE_PATH).resolve()
    destination = (storage_root / storage_key).resolve()

    if not destination.is_relative_to(storage_root):
        raise DocumentStorageError("Invalid storage path.")

    destination.parent.mkdir(parents=True, exist_ok=True)

    max_size = settings.MAX_DOCUMENT_SIZE_MB * 1024 * 1024
    total_size = 0
    checksum = hashlib.sha256()

    try:
        with destination.open("xb") as file:
            while chunk := await upload.read(CHUNK_SIZE):
                total_size += len(chunk)

                if total_size > max_size:
                    raise DocumentStorageError(
                        f"File exceeds the {settings.MAX_DOCUMENT_SIZE_MB} MB limit."
                    )

                checksum.update(chunk)
                file.write(chunk)

        if total_size == 0:
            raise DocumentStorageError("Uploaded file is empty.")

        return storage_key, total_size, checksum.hexdigest()

    except Exception:
        destination.unlink(missing_ok=True)
        raise

    finally:
        await upload.close()
