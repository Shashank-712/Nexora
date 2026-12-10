
import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import engine
from app.models.project import Project
from app.models.user import User
from app.models.workspace import Workspace
from app.schemas.project import ProjectCreate
from app.schemas.workspace import WorkspaceCreate
from app.services.project import (
    create_project,
    delete_user_project,
    get_user_project,
    list_workspace_projects,
    update_user_project,
)
from app.services.workspace import create_workspace


@pytest.fixture
def db_session():
    connection = engine.connect()
    transaction = connection.begin()

    session = Session(
        bind=connection,
        join_transaction_mode="create_savepoint",
    )

    try:
        yield session
    finally:
        session.close()
        transaction.rollback()
        connection.close()


def create_test_user(db_session: Session, email: str) -> User:
    user = User(
        email=email,
        hashed_password="test-hash",
        full_name="Test User",
        is_active=True,
        is_verified=True,
    )
    db_session.add(user)
    db_session.flush()
    return user


def create_test_workspace(db_session: Session, user: User) -> Workspace:
    return create_workspace(
        db_session,
        user.id,
        WorkspaceCreate(name="Test Workspace"),
    )


def test_owner_can_create_project(db_session: Session) -> None:
    user = create_test_user(db_session, "project-owner@example.com")
    workspace = create_test_workspace(db_session, user)

    project = create_project(
        db_session,
        workspace.id,
        user.id,
        ProjectCreate(name="Nexora Core"),
    )

    assert project is not None
    assert project.name == "Nexora Core"
    assert project.slug == "nexora-core"
    assert project.workspace_id == workspace.id
    assert project.created_by_id == user.id


def test_workspace_member_can_list_projects(db_session: Session) -> None:
    owner = create_test_user(db_session, "project-list-owner@example.com")
    workspace = create_test_workspace(db_session, owner)

    create_project(
        db_session,
        workspace.id,
        owner.id,
        ProjectCreate(name="Project One"),
    )
    create_project(
        db_session,
        workspace.id,
        owner.id,
        ProjectCreate(name="Project Two"),
    )

    projects = list_workspace_projects(
        db_session,
        workspace.id,
        owner.id,
    )

    assert projects is not None
    assert len(projects) == 2


def test_non_member_cannot_list_projects(db_session: Session) -> None:
    owner = create_test_user(db_session, "project-isolation-owner@example.com")
    outsider = create_test_user(db_session, "project-outsider@example.com")
    workspace = create_test_workspace(db_session, owner)

    projects = list_workspace_projects(
        db_session,
        workspace.id,
        outsider.id,
    )

    assert projects is None


def test_non_member_cannot_get_project(db_session: Session) -> None:
    owner = create_test_user(db_session, "project-get-owner@example.com")
    outsider = create_test_user(db_session, "project-get-outsider@example.com")
    workspace = create_test_workspace(db_session, owner)

    project = create_project(
        db_session,
        workspace.id,
        owner.id,
        ProjectCreate(name="Private Project"),
    )

    assert project is not None

    result = get_user_project(
        db_session,
        project.id,
        outsider.id,
    )

    assert result is None


def test_project_slug_is_unique_within_workspace(db_session: Session) -> None:
    owner = create_test_user(db_session, "project-slug-owner@example.com")
    workspace = create_test_workspace(db_session, owner)

    first = create_project(
        db_session,
        workspace.id,
        owner.id,
        ProjectCreate(name="Demo Project"),
    )
    second = create_project(
        db_session,
        workspace.id,
        owner.id,
        ProjectCreate(name="Demo Project"),
    )

    assert first is not None
    assert second is not None
    assert first.slug == "demo-project"
    assert second.slug == "demo-project-2"


def test_owner_can_update_project(db_session: Session) -> None:
    owner = create_test_user(db_session, "project-update-owner@example.com")
    workspace = create_test_workspace(db_session, owner)

    project = create_project(
        db_session,
        workspace.id,
        owner.id,
        ProjectCreate(name="Old Name"),
    )

    assert project is not None

    updated = update_user_project(
        db_session,
        project.id,
        owner.id,
        {
            "name": "New Name",
            "description": "Updated description",
            "status": "archived",
        },
    )

    assert updated is not None
    assert updated.name == "New Name"
    assert updated.slug == "new-name"
    assert updated.description == "Updated description"
    assert updated.status == "archived"


def test_non_member_cannot_update_project(db_session: Session) -> None:
    owner = create_test_user(db_session, "project-update-owner2@example.com")
    outsider = create_test_user(db_session, "project-update-outsider@example.com")
    workspace = create_test_workspace(db_session, owner)

    project = create_project(
        db_session,
        workspace.id,
        owner.id,
        ProjectCreate(name="Protected Project"),
    )

    assert project is not None

    updated = update_user_project(
        db_session,
        project.id,
        outsider.id,
        {"name": "Unauthorized Change"},
    )

    assert updated is None


def test_owner_can_delete_project(db_session: Session) -> None:
    owner = create_test_user(db_session, "project-delete-owner@example.com")
    workspace = create_test_workspace(db_session, owner)

    project = create_project(
        db_session,
        workspace.id,
        owner.id,
        ProjectCreate(name="Delete Me"),
    )

    assert project is not None

    deleted = delete_user_project(
        db_session,
        project.id,
        owner.id,
    )

    assert deleted is True
    assert db_session.scalar(
        select(Project).where(Project.id == project.id)
    ) is None


def test_non_member_cannot_delete_project(db_session: Session) -> None:
    owner = create_test_user(db_session, "project-delete-owner2@example.com")
    outsider = create_test_user(db_session, "project-delete-outsider@example.com")
    workspace = create_test_workspace(db_session, owner)

    project = create_project(
        db_session,
        workspace.id,
        owner.id,
        ProjectCreate(name="Keep Me"),
    )

    assert project is not None

    deleted = delete_user_project(
        db_session,
        project.id,
        outsider.id,
    )

    assert deleted is False
    assert db_session.get(Project, project.id) is not None

def test_updating_project_with_same_name_preserves_slug(
    db_session: Session,
) -> None:
    owner = create_test_user(db_session, "project-same-name@example.com")
    workspace = create_test_workspace(db_session, owner)

    project = create_project(
        db_session,
        workspace.id,
        owner.id,
        ProjectCreate(name="Nexora Core"),
    )

    assert project is not None
    original_slug = project.slug

    updated = update_user_project(
        db_session,
        project.id,
        owner.id,
        {"name": "Nexora Core"},
    )

    assert updated is not None
    assert updated.name == "Nexora Core"
    assert updated.slug == original_slug
