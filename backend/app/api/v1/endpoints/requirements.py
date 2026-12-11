
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.requirement.response import RequirementResponse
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
)

router = APIRouter(tags=["Requirements"])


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

    try:
        extract_and_save_requirements(
            db,
            document_id=document_id,
        )
    except DocumentNotProcessedError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    except RequirementsAlreadyExtractedError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    except NoRequirementsExtractedError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    except GeminiProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
    except RequirementServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    return list_project_requirements(
        db,
        project_id=document.project_id,
    )


@router.get(
    "/projects/{project_id}/requirements",
    response_model=list[RequirementResponse],
)
def get_project_requirements(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = get_user_project(
        db,
        project_id,
        current_user.id,
    )

    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )

    return list_project_requirements(
        db,
        project_id=project_id,
    )


@router.get(
    "/requirements/{requirement_id}",
    response_model=RequirementResponse,
)
def get_requirement_details(
    requirement_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    requirement = get_requirement(
        db,
        requirement_id=requirement_id,
    )

    if requirement is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Requirement not found.",
        )

    project = get_user_project(
        db,
        requirement.project_id,
        current_user.id,
    )

    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Requirement not found.",
        )

    return requirement
