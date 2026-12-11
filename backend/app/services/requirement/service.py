
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.document import Document, DocumentStatus
from app.models.requirement import (
    Requirement,
    RequirementPriority,
    RequirementReviewStatus,
    RequirementType,
)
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


def extract_and_save_requirements(
    db: Session,
    *,
    document_id: int,
) -> RequirementExtractionResult:
    document = db.get(Document, document_id)

    if document is None:
        raise RequirementServiceError("Document not found.")

    if document.status != DocumentStatus.PROCESSED:
        raise DocumentNotProcessedError(
            "Document must be processed before requirement extraction."
        )

    if not document.extracted_text or not document.extracted_text.strip():
        raise DocumentNotProcessedError(
            "Document has no extracted text to analyze."
        )

    existing = db.scalars(
        select(Requirement).where(
            Requirement.document_id == document_id
        )
    ).all()

    if existing:
        raise RequirementsAlreadyExtractedError(
            "Requirements have already been extracted from this document."
        )

    result = extract_requirements_from_text(document.extracted_text)

    if not result.requirements:
        raise NoRequirementsExtractedError(
            "No clear requirements were found in this document."
        )

    project_requirements = db.scalars(
        select(Requirement).where(
            Requirement.project_id == document.project_id
        )
    ).all()

    next_number = len(project_requirements) + 1

    for index, extracted in enumerate(result.requirements):
        requirement = Requirement(
            project_id=document.project_id,
            document_id=document.id,
            requirement_key=f"REQ-{next_number + index:03d}",
            title=extracted.title,
            description=extracted.description,
            requirement_type=RequirementType(
                extracted.requirement_type
            ),
            priority=RequirementPriority(extracted.priority),
            confidence_score=extracted.confidence_score,
            review_status=RequirementReviewStatus.PENDING,
            source_page=None,
            source_text=extracted.source_text,
        )
        db.add(requirement)

    db.flush()
    db.commit()

    return result


def list_project_requirements(
    db: Session,
    *,
    project_id: int,
) -> list[Requirement]:
    statement = (
        select(Requirement)
        .where(Requirement.project_id == project_id)
        .order_by(Requirement.created_at, Requirement.id)
    )
    return list(db.scalars(statement).all())


def get_requirement(
    db: Session,
    *,
    requirement_id: int,
) -> Requirement | None:
    return db.get(Requirement, requirement_id)

def update_requirement(
    db: Session,
    *,
    requirement: Requirement,
    data: RequirementUpdate,
) -> Requirement:
    updates = data.model_dump(exclude_unset=True)

    if "requirement_type" in updates:
        updates["requirement_type"] = RequirementType(
            updates["requirement_type"]
        )

    if "priority" in updates:
        updates["priority"] = RequirementPriority(
            updates["priority"]
        )

    for field, value in updates.items():
        setattr(requirement, field, value)

    db.commit()
    db.refresh(requirement)
    return requirement


def review_requirement(
    db: Session,
    *,
    requirement: Requirement,
    review_status: str,
) -> Requirement:
    if review_status not in {"approved", "rejected"}:
        raise ValueError("Review status must be approved or rejected.")

    requirement.review_status = RequirementReviewStatus(review_status)
    db.commit()
    db.refresh(requirement)
    return requirement