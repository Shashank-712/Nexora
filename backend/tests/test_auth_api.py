
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.dependencies import get_db
from app.db.session import engine
from app.main import app

client = TestClient(app)


def test_registration_and_login_and_current_user():
    connection = engine.connect()
    transaction = connection.begin()

    db_session = Session(
        bind=connection,
        join_transaction_mode="create_savepoint",
    )

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    email = "api-integration@example.com"
    password = "IntegrationPassword123!"

    try:
        register_response = client.post(
            "/api/v1/auth/register",
            json={
                "email": email,
                "password": password,
                "full_name": "API Integration Test",
            },
        )

        assert register_response.status_code == 201

        login_response = client.post(
            "/api/v1/auth/login",
            data={
                "username": email,
                "password": password,
            },
        )

        assert login_response.status_code == 200

        token = login_response.json()["access_token"]

        profile_response = client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert profile_response.status_code == 200
        assert profile_response.json()["email"] == email

        unauthorized_response = client.get("/api/v1/auth/me")

        assert unauthorized_response.status_code == 401

    finally:
        app.dependency_overrides.clear()
        db_session.close()
        transaction.rollback()
        connection.close()
