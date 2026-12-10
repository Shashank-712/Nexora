from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.document import DocumentProcessingResponse
from app.services.document.document_service import get_project_document
from app.services.document.processing_service import (
    DocumentProcessingError,
    process_document,
)

router = APIRouter(tags=["Document Processing"])


@router.post(
    "/documents/{document_id}/process",
    response_model=DocumentProcessingResponse,
)
def process_document_endpoint(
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
        raise HTTPException(status_code=404, detail="Document not found")

    try:
        return process_document(db, document)
    except DocumentProcessingError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.get(
    "/documents/{document_id}/text",
    response_model=DocumentProcessingResponse,
)
def get_document_text(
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
        raise HTTPException(status_code=404, detail="Document not found")

    if document.status != "processed":
        raise HTTPException(
            status_code=409,
            detail="Document has not been processed successfully.",
        )

    return document