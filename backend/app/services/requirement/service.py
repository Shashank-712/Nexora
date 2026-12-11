from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.document import Document, DocumentStatus
from app.models.requirement import (
    Requirement,
    RequirementPriority,
    RequirementReviewStatus,
    RequirementType,
)
from app.models.requirement_history import RequirementHistory
from app.schemas.requirement.extraction import RequirementExtractionResult
from app.schemas.requirement.update import RequirementUpdate
from app.services.ai.gemini_provider import extract_requirements_from_text


class RequirementServiceError(Exception):
    pass


class DocumentNotProcessedError(RequirementServiceError):
    pass


class RequirementsAlreadyExtractedError(RequirementServiceError):
    pass


class NoRequirementsExtractedError(RequirementServiceError):
    pass


def extract_and_save_requirements(db: Session, *, document_id: int) -> RequirementExtractionResult:
    document = db.get(Document, document_id)
    if document is None:
        raise RequirementServiceError("Document not found.")
    if document.status != DocumentStatus.PROCESSED:
        raise DocumentNotProcessedError("Document must be processed before requirement extraction.")
    if not document.extracted_text or not document.extracted_text.strip():
        raise DocumentNotProcessedError("Document has no extracted text to analyze.")

    existing = db.scalars(select(Requirement).where(Requirement.document_id == document_id)).all()
    if existing:
        raise RequirementsAlreadyExtractedError(
            "Requirements have already been extracted from this document."
        )

    result = extract_requirements_from_text(document.extracted_text)
    if not result.requirements:
        raise NoRequirementsExtractedError("No clear requirements were found in this document.")

    project_requirements = db.scalars(
        select(Requirement).where(Requirement.project_id == document.project_id)
    ).all()
    next_number = len(project_requirements) + 1

    for index, extracted in enumerate(result.requirements):
        db.add(
            Requirement(
                project_id=document.project_id,
                document_id=document.id,
                requirement_key=f"REQ-{next_number + index:03d}",
                title=extracted.title,
                description=extracted.description,
                requirement_type=RequirementType(extracted.requirement_type),
                priority=RequirementPriority(extracted.priority),
                confidence_score=extracted.confidence_score,
                review_status=RequirementReviewStatus.PENDING,
                source_page=None,
                source_text=extracted.source_text,
            )
        )
    db.flush()
    db.commit()
    return result


def list_project_requirements(db: Session, *, project_id: int) -> list[Requirement]:
    statement = (
        select(Requirement)
        .where(Requirement.project_id == project_id)
        .order_by(Requirement.created_at, Requirement.id)
    )
    return list(db.scalars(statement).all())


def get_requirement(db: Session, *, requirement_id: int) -> Requirement | None:
    return db.get(Requirement, requirement_id)


def list_requirement_history(db: Session, *, requirement_id: int) -> list[RequirementHistory]:
    statement = (
        select(RequirementHistory)
        .where(RequirementHistory.requirement_id == requirement_id)
        .order_by(RequirementHistory.created_at.desc(), RequirementHistory.id.desc())
    )
    return list(db.scalars(statement).all())


def _snapshot(requirement: Requirement, fields: set[str]) -> dict:
    values = {}
    for field in fields:
        value = getattr(requirement, field)
        values[field] = value.value if hasattr(value, "value") else value
    return values


def update_requirement(
    db: Session,
    *,
    requirement: Requirement,
    data: RequirementUpdate,
    changed_by_id: int,
) -> Requirement:
    updates = data.model_dump(exclude_unset=True)
    if "requirement_type" in updates:
        updates["requirement_type"] = RequirementType(updates["requirement_type"])
    if "priority" in updates:
        updates["priority"] = RequirementPriority(updates["priority"])

    previous = _snapshot(requirement, set(updates))
    new_values = {
        field: value.value if hasattr(value, "value") else value
        for field, value in updates.items()
    }
    changed = {field: value for field, value in updates.items() if previous[field] != new_values[field]}
    if changed:
        db.add(
            RequirementHistory(
                requirement_id=requirement.id,
                changed_by_id=changed_by_id,
                change_type="edited",
                previous_values={field: previous[field] for field in changed},
                new_values={field: new_values[field] for field in changed},
            )
        )
        for field, value in changed.items():
            setattr(requirement, field, value)
        db.commit()
        db.refresh(requirement)
    return requirement


def review_requirement(
    db: Session,
    *,
    requirement: Requirement,
    review_status: str,
    changed_by_id: int,
) -> Requirement:
    if review_status not in {"approved", "rejected"}:
        raise ValueError("Review status must be approved or rejected.")

    old_status = requirement.review_status.value
    if old_status != review_status:
        db.add(
            RequirementHistory(
                requirement_id=requirement.id,
                changed_by_id=changed_by_id,
                change_type="review",
                previous_values={"review_status": old_status},
                new_values={"review_status": review_status},
            )
        )
        requirement.review_status = RequirementReviewStatus(review_status)
        db.commit()
        db.refresh(requirement)
    return requirement
