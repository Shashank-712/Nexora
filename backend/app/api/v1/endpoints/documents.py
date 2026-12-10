
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.core.config import settings
from app.models.user import User
from app.schemas.document import DocumentResponse
from app.services.document.document_service import (
    create_document,
    get_project_document,
    list_project_documents,
)
from app.services.document.storage import DocumentStorageError, store_document
from app.services.project.service import get_user_project

router = APIRouter(tags=["Documents"])


@router.post(
    "/projects/{project_id}/documents",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_project_document(
    project_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = get_user_project(db, project_id, current_user.id)

    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )

    original_filename = Path(file.filename or "document").name

    try:
        storage_key, file_size, checksum = await store_document(
            file,
            project_id,
        )
    except DocumentStorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    try:
        document = create_document(
            db,
            project_id=project_id,
            uploaded_by_id=current_user.id,
            original_filename=original_filename,
            storage_key=storage_key,
            mime_type=file.content_type or "application/octet-stream",
            file_size=file_size,
            checksum_sha256=checksum,
        )

        db.commit()
        db.refresh(document)

        return document

    except Exception:
        db.rollback()

        storage_root = Path(settings.DOCUMENT_STORAGE_PATH).resolve()
        storage_path = (storage_root / storage_key).resolve()

        if storage_path.is_relative_to(storage_root):
            storage_path.unlink(missing_ok=True)

        raise


@router.get(
    "/projects/{project_id}/documents",
    response_model=list[DocumentResponse],
)
def get_project_documents(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = get_user_project(db, project_id, current_user.id)

    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )

    return list_project_documents(
        db,
        project_id=project_id,
        user_id=current_user.id,
    )


@router.get(
    "/documents/{document_id}",
    response_model=DocumentResponse,
)
def get_document_metadata(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    document = get_project_document(
        db,
        document_id=document_id,
        user_id=current_user.id,
    )

    if document is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )

    return document
