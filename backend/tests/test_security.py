
import jwt
import pytest

from app.core.security.jwt import (
    create_access_token,
    decode_access_token,
)
from app.core.security.password import (
    hash_password,
    verify_password,
)


def test_password_hashing():
    password = "TestPassword123!"

    hashed_password = hash_password(password)

    assert hashed_password != password
    assert verify_password(password, hashed_password)
    assert not verify_password("WrongPassword123!", hashed_password)


def test_jwt_creation_and_decoding():
    token = create_access_token(subject="123")

    payload = decode_access_token(token)

    assert payload["sub"] == "123"
    assert "exp" in payload
    assert "iat" in payload


def test_invalid_jwt_is_rejected():
    with pytest.raises(jwt.InvalidTokenError):
        decode_access_token("invalid.token.value")
