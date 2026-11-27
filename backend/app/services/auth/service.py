
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security.jwt import create_access_token
from app.core.security.password import hash_password, verify_password
from app.models.user import User
from app.schemas.auth import UserRegister


def register_user(db: Session, user_data: UserRegister) -> User:
    """Register a new user."""
    existing_user = db.scalar(
        select(User).where(User.email == str(user_data.email).lower())
    )

    if existing_user:
        raise ValueError("An account with this email already exists.")

    user = User(
        email=str(user_data.email).lower(),
        full_name=user_data.full_name,
        hashed_password=hash_password(user_data.password),
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


def authenticate_user(db: Session, email: str, password: str) -> User | None:
    """Authenticate a user using email and password."""
    user = db.scalar(
        select(User).where(User.email == email.lower())
    )

    if user is None:
        return None

    if not user.is_active:
        return None

    if not verify_password(password, user.hashed_password):
        return None

    return user


def create_user_access_token(user: User) -> str:
    """Create an access token for an authenticated user."""
    return create_access_token(subject=str(user.id))
