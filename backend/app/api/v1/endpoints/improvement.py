from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.requirement.improvement import (
    RequirementImprovementResult,
)
from app.services.ai.improvement_provider import (
    improve_requirement,
    RequirementImprovementProviderError,
)
from app.services.project.service import get_user_project
from app.services.requirement.service import get_requirement


router = APIRouter(tags=["AI Requirement Improvement"])


@router.post(
    "/requirements/{requirement_id}/improve",
    response_model=RequirementImprovementResult,
)
def generate_requirement_improvement(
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
            status_code=404,
            detail="Requirement not found.",
        )

    project = get_user_project(
        db,
        requirement.project_id,
        current_user.id,
    )

    if project is None:
        raise HTTPException(
            status_code=404,
            detail="Requirement not found.",
        )

    payload = {
        "title": requirement.title,
        "description": requirement.description,
        "requirement_type": requirement.requirement_type.value,
        "priority": requirement.priority.value,
        "source_text": requirement.source_text,
    }

    try:
        return improve_requirement(payload)

    except RequirementImprovementProviderError as exc:
        raise HTTPException(
            status_code=502,
            detail=str(exc),
        ) from exc