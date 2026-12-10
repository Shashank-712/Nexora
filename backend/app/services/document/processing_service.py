import re
from pathlib import Path

import pymupdf
from docx import Document as DocxDocument
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.document import Document, DocumentStatus


class DocumentProcessingError(Exception):
    pass


def extract_text(file_path: Path) -> str:
    extension = file_path.suffix.lower()

    try:
        if extension == ".pdf":
            with pymupdf.open(file_path) as pdf:
                text = "\n".join(page.get_text("text") for page in pdf)

        elif extension == ".docx":
            doc = DocxDocument(file_path)
            paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
            tables = [
                " | ".join(cell.text.strip() for cell in row.cells)
                for table in doc.tables
                for row in table.rows
            ]
            text = "\n".join(paragraphs + tables)

        elif extension in {".txt", ".md"}:
            text = file_path.read_text(encoding="utf-8-sig")

        else:
            raise DocumentProcessingError(
                f"Unsupported file extension: {extension}"
            )

    except DocumentProcessingError:
        raise
    except Exception as exc:
        raise DocumentProcessingError(
            "Unable to extract text from this document."
        ) from exc

    text = text.replace("\x00", "")
    text = re.sub(r"[ \t]+", " ", text)
    text = "\n".join(line.strip() for line in text.splitlines())
    text = re.sub(r"\n{3,}", "\n\n", text).strip()

    if not text:
        raise DocumentProcessingError(
            "No readable text was found in the document."
        )

    return text


def process_document(db: Session, document: Document) -> Document:
    document.status = DocumentStatus.PROCESSING
    document.failure_reason = None
    db.commit()

    try:
        storage_root = Path(settings.DOCUMENT_STORAGE_PATH).resolve()
        file_path = (storage_root / document.storage_key).resolve()

        if not file_path.is_relative_to(storage_root):
            raise DocumentProcessingError("Invalid document storage path.")

        if not file_path.is_file():
            raise DocumentProcessingError("Stored document file is missing.")

        extracted_text = extract_text(file_path)

        document.extracted_text = extracted_text
        document.status = DocumentStatus.PROCESSED
        document.failure_reason = None

    except Exception as exc:
        document.status = DocumentStatus.FAILED
        document.failure_reason = str(exc)[:2000]
        db.commit()

        if isinstance(exc, DocumentProcessingError):
            raise

        raise DocumentProcessingError("Document processing failed.") from exc

    db.commit()
    db.refresh(document)
    return document
