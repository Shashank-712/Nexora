
import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.project import Project
from app.models.workspace import WorkspaceMember
from app.schemas.project import ProjectCreate


def generate_project_slug(
    db: Session,
    workspace_id: int,
    name: str,
) -> str:
    """Generate a unique project slug within a workspace."""
    base_slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")

    if not base_slug:
        base_slug = "project"

    slug = base_slug
    counter = 2

    while db.scalar(
        select(Project.id).where(
            Project.workspace_id == workspace_id,
            Project.slug == slug,
        )
    ) is not None:
        slug = f"{base_slug}-{counter}"
        counter += 1

    return slug


def get_workspace_membership(
    db: Session,
    workspace_id: int,
    user_id: int,
) -> WorkspaceMember | None:
    """Return the user's membership in a workspace."""
    return db.get(
        WorkspaceMember,
        (workspace_id, user_id),
    )


def create_project(
    db: Session,
    workspace_id: int,
    user_id: int,
    project_data: ProjectCreate,
) -> Project | None:
    """Create a project if the user is a workspace owner or admin."""
    membership = get_workspace_membership(
        db,
        workspace_id,
        user_id,
    )

    if membership is None or membership.role not in {"owner", "admin"}:
        return None

    project = Project(
        workspace_id=workspace_id,
        name=project_data.name,
        slug=generate_project_slug(
            db,
            workspace_id,
            project_data.name,
        ),
        description=project_data.description,
        created_by_id=user_id,
    )

    db.add(project)
    db.commit()
    db.refresh(project)

    return project


def list_workspace_projects(
    db: Session,
    workspace_id: int,
    user_id: int,
) -> list[Project] | None:
    """List projects if the user belongs to the workspace."""
    membership = get_workspace_membership(
        db,
        workspace_id,
        user_id,
    )

    if membership is None:
        return None

    statement = (
        select(Project)
        .where(Project.workspace_id == workspace_id)
        .order_by(Project.created_at.desc())
    )

    return list(db.scalars(statement).all())


def get_user_project(
    db: Session,
    project_id: int,
    user_id: int,
) -> Project | None:
    """Return a project only if the user belongs to its workspace."""
    statement = (
        select(Project)
        .join(
            WorkspaceMember,
            WorkspaceMember.workspace_id == Project.workspace_id,
        )
        .where(
            Project.id == project_id,
            WorkspaceMember.user_id == user_id,
        )
    )

    return db.scalar(statement)


def update_user_project(
    db: Session,
    project_id: int,
    user_id: int,
    updates: dict,
) -> Project | None:
    """Update a project if the user is a workspace owner or admin."""
    project = db.get(Project, project_id)

    if project is None:
        return None

    membership = get_workspace_membership(
        db,
        project.workspace_id,
        user_id,
    )

    if membership is None or membership.role not in {"owner", "admin"}:
        return None

    if "name" in updates and updates["name"] is not None:
        new_name = updates["name"]

        if new_name != project.name:
            project.name = new_name
            project.slug = generate_project_slug(
                db,
                project.workspace_id,
                new_name,
            )

    if "description" in updates:
        project.description = updates["description"]

    if "status" in updates and updates["status"] is not None:
        project.status = updates["status"]

    db.commit()
    db.refresh(project)

    return project


def delete_user_project(
    db: Session,
    project_id: int,
    user_id: int,
) -> bool:
    """Delete a project if the user is a workspace owner or admin."""
    project = db.get(Project, project_id)

    if project is None:
        return False

    membership = get_workspace_membership(
        db,
        project.workspace_id,
        user_id,
    )

    if membership is None or membership.role not in {"owner", "admin"}:
        return False

    db.delete(project)
    db.commit()

    return True
