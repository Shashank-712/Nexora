
import pytest
from sqlalchemy.orm import Session

from app.db.session import engine
from app.models.user import User
from app.models.workspace import WorkspaceMember
from app.schemas.workspace import WorkspaceCreate
from app.services.workspace import (
    create_workspace,
    delete_user_workspace,
    get_user_workspace,
    list_user_workspaces,
    update_user_workspace,
)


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


def create_test_user(db: Session, email: str) -> User:
    user = User(
        email=email,
        hashed_password="test-hash",
        full_name="Workspace Test User",
    )
    db.add(user)
    db.flush()
    return user


def test_create_workspace_assigns_owner(db_session: Session):
    user = create_test_user(db_session, "workspace-owner@example.com")

    workspace = create_workspace(
        db_session,
        user.id,
        WorkspaceCreate(name="Engineering Team"),
    )

    membership = db_session.get(
        WorkspaceMember,
        (workspace.id, user.id),
    )

    assert workspace.name == "Engineering Team"
    assert workspace.slug == "engineering-team"
    assert membership is not None
    assert membership.role == "owner"


def test_workspace_membership_isolation(db_session: Session):
    owner = create_test_user(db_session, "owner@example.com")
    stranger = create_test_user(db_session, "stranger@example.com")

    workspace = create_workspace(
        db_session,
        owner.id,
        WorkspaceCreate(name="Private Workspace"),
    )

    assert get_user_workspace(
        db_session, workspace.id, owner.id
    ) is not None

    assert get_user_workspace(
        db_session, workspace.id, stranger.id
    ) is None

    assert workspace not in list_user_workspaces(
        db_session, stranger.id
    )


def test_admin_can_update_but_cannot_delete(db_session: Session):
    owner = create_test_user(db_session, "admin-owner@example.com")
    admin = create_test_user(db_session, "admin@example.com")

    workspace = create_workspace(
        db_session,
        owner.id,
        WorkspaceCreate(name="Original Workspace"),
    )

    db_session.add(
        WorkspaceMember(
            workspace_id=workspace.id,
            user_id=admin.id,
            role="admin",
        )
    )
    db_session.commit()

    updated = update_user_workspace(
        db_session,
        workspace.id,
        admin.id,
        "Updated Workspace",
    )

    assert updated is not None
    assert updated.name == "Updated Workspace"

    assert delete_user_workspace(
        db_session,
        workspace.id,
        admin.id,
    ) is False


def test_only_owner_can_delete_workspace(db_session: Session):
    owner = create_test_user(db_session, "delete-owner@example.com")
    member = create_test_user(db_session, "delete-member@example.com")

    workspace = create_workspace(
        db_session,
        owner.id,
        WorkspaceCreate(name="Delete Test Workspace"),
    )

    db_session.add(
        WorkspaceMember(
            workspace_id=workspace.id,
            user_id=member.id,
            role="member",
        )
    )
    db_session.commit()

    assert delete_user_workspace(
        db_session,
        workspace.id,
        member.id,
    ) is False

    assert delete_user_workspace(
        db_session,
        workspace.id,
        owner.id,
    ) is True

    assert db_session.get(
        type(workspace),
        workspace.id,
    ) is None
