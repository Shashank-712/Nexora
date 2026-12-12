from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.requirement.intelligence import RequirementIntelligenceReportResponse
from app.services.project.service import get_user_project
from app.services.requirement.intelligence_service import (
    analyze_project_requirements, list_project_intelligence_reports,
)
from app.services.ai.intelligence_provider import IntelligenceProviderError

router = APIRouter(tags=["Requirement Intelligence"])

@router.post("/projects/{project_id}/requirements/analyze",
             response_model=RequirementIntelligenceReportResponse, status_code=201)
def analyze_project(project_id: int, db: Session = Depends(get_db),
                    current_user: User = Depends(get_current_user)):
    if get_user_project(db, project_id, current_user.id) is None:
        raise HTTPException(status_code=404, detail="Project not found.")
    try:
        return analyze_project_requirements(db, project_id=project_id, user_id=current_user.id)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except IntelligenceProviderError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

@router.get("/projects/{project_id}/requirements/intelligence",
            response_model=list[RequirementIntelligenceReportResponse])
def get_reports(project_id: int, db: Session = Depends(get_db),
                current_user: User = Depends(get_current_user)):
    if get_user_project(db, project_id, current_user.id) is None:
        raise HTTPException(status_code=404, detail="Project not found.")
    return list_project_intelligence_reports(db, project_id=project_id)
