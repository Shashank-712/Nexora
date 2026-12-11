from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.requirement.history import RequirementHistoryResponse
from app.schemas.requirement.response import RequirementResponse
from app.schemas.requirement.update import RequirementUpdate
from app.services.ai.gemini_provider import GeminiProviderError
from app.services.document.document_service import get_project_document
from app.services.project.service import get_user_project
from app.services.requirement import (
    DocumentNotProcessedError,
    NoRequirementsExtractedError,
    RequirementsAlreadyExtractedError,
    RequirementServiceError,
    extract_and_save_requirements,
    get_requirement,
    list_project_requirements,
    list_requirement_history,
    review_requirement,
    update_requirement,
)

router = APIRouter(tags=["Requirements"])


class RequirementReviewRequest(BaseModel):
    review_status: Literal["approved", "rejected"]


@router.post(
    "/documents/{document_id}/extract-requirements",
    response_model=list[RequirementResponse],
    status_code=status.HTTP_201_CREATED,
)
def extract_document_requirements(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    document = get_project_document(db, document_id=document_id, user_id=current_user.id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found.")
    try:
        extract_and_save_requirements(db, document_id=document_id)
    except DocumentNotProcessedError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except RequirementsAlreadyExtractedError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except NoRequirementsExtractedError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except GeminiProviderError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except RequirementServiceError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return list_project_requirements(db, project_id=document.project_id)


@router.get("/projects/{project_id}/requirements", response_model=list[RequirementResponse])
def get_project_requirements(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = get_user_project(db, project_id, current_user.id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found.")
    return list_project_requirements(db, project_id=project_id)


def _get_accessible_requirement(db: Session, requirement_id: int, user_id: int):
    requirement = get_requirement(db, requirement_id=requirement_id)
    if requirement is None or get_user_project(db, requirement.project_id, user_id) is None:
        raise HTTPException(status_code=404, detail="Requirement not found.")
    return requirement


@router.get("/requirements/{requirement_id}", response_model=RequirementResponse)
def get_requirement_details(
    requirement_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return _get_accessible_requirement(db, requirement_id, current_user.id)


@router.patch("/requirements/{requirement_id}", response_model=RequirementResponse)
def patch_requirement(
    requirement_id: int,
    data: RequirementUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    requirement = _get_accessible_requirement(db, requirement_id, current_user.id)
    return update_requirement(db, requirement=requirement, data=data, changed_by_id=current_user.id)


@router.post("/requirements/{requirement_id}/review", response_model=RequirementResponse)
def set_requirement_review(
    requirement_id: int,
    data: RequirementReviewRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    requirement = _get_accessible_requirement(db, requirement_id, current_user.id)
    try:
        return review_requirement(
            db,
            requirement=requirement,
            review_status=data.review_status,
            changed_by_id=current_user.id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.get(
    "/requirements/{requirement_id}/history",
    response_model=list[RequirementHistoryResponse],
)
def get_requirement_change_history(
    requirement_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_accessible_requirement(db, requirement_id, current_user.id)
    return list_requirement_history(db, requirement_id=requirement_id)
