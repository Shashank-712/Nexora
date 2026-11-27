
import pytest
from sqlalchemy.orm import Session

from app.db.session import engine
from app.schemas.auth import UserRegister
from app.services.auth import (
    authenticate_user,
    create_user_access_token,
    register_user,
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


def test_register_user(db_session: Session):
    user_data = UserRegister(
        email="auth-test@example.com",
        password="TestPassword123!",
        full_name="Authentication Test",
    )

    user = register_user(db_session, user_data)

    assert user.id is not None
    assert user.email == "auth-test@example.com"
    assert user.full_name == "Authentication Test"
    assert user.hashed_password != "TestPassword123!"


def test_duplicate_registration_is_rejected(db_session: Session):
    user_data = UserRegister(
        email="duplicate@example.com",
        password="TestPassword123!",
        full_name="Duplicate Test",
    )

    register_user(db_session, user_data)

    with pytest.raises(ValueError, match="already exists"):
        register_user(db_session, user_data)


def test_user_authentication(db_session: Session):
    user_data = UserRegister(
        email="login-test@example.com",
        password="TestPassword123!",
        full_name="Login Test",
    )

    user = register_user(db_session, user_data)

    authenticated_user = authenticate_user(
        db_session,
        user.email,
        "TestPassword123!",
    )

    assert authenticated_user is not None
    assert authenticated_user.id == user.id

    assert authenticate_user(
        db_session,
        user.email,
        "WrongPassword123!",
    ) is None


def test_create_user_access_token(db_session: Session):
    user_data = UserRegister(
        email="token-test@example.com",
        password="TestPassword123!",
        full_name="Token Test",
    )

    user = register_user(db_session, user_data)
    token = create_user_access_token(user)

    assert isinstance(token, str)
    assert len(token) > 0

