from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models.requirement import Requirement
from app.models.requirement_intelligence import RequirementIntelligenceReport
from app.services.ai.intelligence_provider import analyze_requirements

def analyze_project_requirements(db: Session, *, project_id: int, user_id: int):
    requirements = db.scalars(
        select(Requirement).where(Requirement.project_id == project_id)
        .order_by(Requirement.id)
    ).all()
    if not requirements:
        raise ValueError("This project has no requirements to analyze.")
    payload = [
        {"id": r.id, "requirement_key": r.requirement_key, "title": r.title,
         "description": r.description, "type": r.requirement_type.value,
         "priority": r.priority.value, "review_status": r.review_status.value,
         "source_text": r.source_text, "source_page": r.source_page}
        for r in requirements
    ]
    result = analyze_requirements(payload)
    report = RequirementIntelligenceReport(
        project_id=project_id,
        created_by_id=user_id,
        model_name="gemini-2.5-flash",
        overall_score=result.overall_score,
        summary=result.summary,
        results=result.model_dump(),
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report

def list_project_intelligence_reports(db: Session, *, project_id: int):
    return list(db.scalars(
        select(RequirementIntelligenceReport)
        .where(RequirementIntelligenceReport.project_id == project_id)
        .order_by(RequirementIntelligenceReport.created_at.desc())
    ).all())
