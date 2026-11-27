
import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.workspace import Workspace, WorkspaceMember
from app.schemas.workspace import WorkspaceCreate


def generate_workspace_slug(db: Session, name: str) -> str:
    """Generate a globally unique slug for a workspace."""
    base_slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")

    if not base_slug:
        base_slug = "workspace"

    slug = base_slug
    counter = 2

    while db.scalar(
        select(Workspace.id).where(Workspace.slug == slug)
    ) is not None:
        slug = f"{base_slug}-{counter}"
        counter += 1

    return slug


def create_workspace(
    db: Session,
    user_id: int,
    workspace_data: WorkspaceCreate,
) -> Workspace:
    """Create a workspace and assign its creator as owner."""
    workspace = Workspace(
        name=workspace_data.name,
        slug=generate_workspace_slug(db, workspace_data.name),
        created_by_id=user_id,
    )

    db.add(workspace)
    db.flush()

    membership = WorkspaceMember(
        workspace_id=workspace.id,
        user_id=user_id,
        role="owner",
    )

    db.add(membership)
    db.commit()
    db.refresh(workspace)

    return workspace


def list_user_workspaces(
    db: Session,
    user_id: int,
) -> list[Workspace]:
    """Return all workspaces the user belongs to."""
    statement = (
        select(Workspace)
        .join(
            WorkspaceMember,
            WorkspaceMember.workspace_id == Workspace.id,
        )
        .where(WorkspaceMember.user_id == user_id)
        .order_by(Workspace.created_at.desc())
    )

    return list(db.scalars(statement).all())


def get_user_workspace(
    db: Session,
    workspace_id: int,
    user_id: int,
) -> Workspace | None:
    """Return a workspace only if the user is a member."""
    statement = (
        select(Workspace)
        .join(
            WorkspaceMember,
            WorkspaceMember.workspace_id == Workspace.id,
        )
        .where(
            Workspace.id == workspace_id,
            WorkspaceMember.user_id == user_id,
        )
    )

    return db.scalar(statement)


def update_user_workspace(
    db: Session,
    workspace_id: int,
    user_id: int,
    name: str,
) -> Workspace | None:
    """Update a workspace if the user is an owner or admin."""
    membership = db.get(
        WorkspaceMember,
        (workspace_id, user_id),
    )

    if membership is None or membership.role not in {"owner", "admin"}:
        return None

    workspace = db.get(Workspace, workspace_id)

    if workspace is None:
        return None

    if workspace.name != name:
        workspace.name = name
        workspace.slug = generate_workspace_slug(db, name)

    db.commit()
    db.refresh(workspace)

    return workspace


def delete_user_workspace(
    db: Session,
    workspace_id: int,
    user_id: int,
) -> bool:
    """Delete a workspace only if the user is its owner."""
    membership = db.get(
        WorkspaceMember,
        (workspace_id, user_id),
    )

    if membership is None or membership.role != "owner":
        return False

    workspace = db.get(Workspace, workspace_id)

    if workspace is None:
        return False

    db.delete(workspace)
    db.commit()

    return True
