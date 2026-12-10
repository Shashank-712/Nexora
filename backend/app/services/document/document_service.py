from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.document import Document
from app.models.project import Project
from app.models.workspace import WorkspaceMember


def create_document(
    db: Session,
    *,
    project_id: int,
    uploaded_by_id: int,
    original_filename: str,
    storage_key: str,
    mime_type: str,
    file_size: int,
    checksum_sha256: str,
) -> Document:
    document = Document(
        project_id=project_id,
        uploaded_by_id=uploaded_by_id,
        original_filename=original_filename,
        storage_key=storage_key,
        mime_type=mime_type,
        file_size=file_size,
        checksum_sha256=checksum_sha256,
    )

    db.add(document)
    db.flush()

    return document


def list_project_documents(
    db: Session,
    *,
    project_id: int,
    user_id: int,
) -> list[Document]:
    membership_exists = (
        select(WorkspaceMember.user_id)
        .join(Project, Project.workspace_id == WorkspaceMember.workspace_id)
        .where(
            Project.id == project_id,
            WorkspaceMember.user_id == user_id,
        )
        .exists()
    )

    statement = (
        select(Document)
        .where(
            Document.project_id == project_id,
            membership_exists,
        )
        .order_by(Document.uploaded_at.desc(), Document.id.desc())
    )

    return list(db.scalars(statement).all())


def get_project_document(
    db: Session,
    *,
    document_id: int,
    user_id: int,
) -> Document | None:
    membership_exists = (
        select(WorkspaceMember.user_id)
        .join(Project, Project.workspace_id == WorkspaceMember.workspace_id)
        .where(
            Project.id == Document.project_id,
            WorkspaceMember.user_id == user_id,
        )
        .exists()
    )

    statement = select(Document).where(
        Document.id == document_id,
        membership_exists,
    )

    return db.scalar(statement)