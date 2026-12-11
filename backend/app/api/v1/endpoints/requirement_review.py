from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.requirement.response import RequirementResponse
from app.schemas.requirement.update import RequirementReview, RequirementUpdate
from app.services.project.service import get_user_project
from app.services.requirement.service import (
    get_requirement,
    review_requirement,
    update_requirement,
)

router = APIRouter(tags=["Requirement Review"])


def authorized_requirement(db, requirement_id, user_id):
    requirement = get_requirement(db, requirement_id=requirement_id)

    if not requirement or not get_user_project(
        db, requirement.project_id, user_id
    ):
        raise HTTPException(404, "Requirement not found.")

    return requirement


@router.patch(
    "/requirements/{requirement_id}",
    response_model=RequirementResponse,
)
def edit_requirement(
    requirement_id: int,
    data: RequirementUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    requirement = authorized_requirement(db, requirement_id, user.id)

    try:
        return update_requirement(db, requirement=requirement, data=data)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc


@router.post(
    "/requirements/{requirement_id}/review",
    response_model=RequirementResponse,
)
def review(
    requirement_id: int,
    data: RequirementReview,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    requirement = authorized_requirement(db, requirement_id, user.id)

    try:
        return review_requirement(
            db,
            requirement=requirement,
            review_status=data.review_status,
        )
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc