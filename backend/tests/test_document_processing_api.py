from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.dependencies import get_db
from app.core.security.jwt import create_access_token
from app.core.security.password import hash_password
from app.db.session import engine
from app.main import app
from app.models.user import User

client = TestClient(app)


def test_document_processing_api_and_access_control(tmp_path, monkeypatch):
    connection = engine.connect()
    transaction = connection.begin()

    db_session = Session(
        bind=connection,
        join_transaction_mode="create_savepoint",
    )

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    from app.core.config import settings

    monkeypatch.setattr(
        settings,
        "DOCUMENT_STORAGE_PATH",
        str(tmp_path / "documents"),
    )

    try:
        owner = User(
            email="processing-owner@example.com",
            full_name="Processing Owner",
            hashed_password=hash_password("TestPassword123!"),
        )
        outsider = User(
            email="processing-outsider@example.com",
            full_name="Processing Outsider",
            hashed_password=hash_password("TestPassword123!"),
        )

        db_session.add_all([owner, outsider])
        db_session.flush()

        owner_headers = {
            "Authorization": f"Bearer {create_access_token(str(owner.id))}",
        }
        outsider_headers = {
            "Authorization": f"Bearer {create_access_token(str(outsider.id))}",
        }

        workspace_response = client.post(
            "/api/v1/workspaces",
            json={"name": "Processing API Testing"},
            headers=owner_headers,
        )

        assert workspace_response.status_code == 201
        workspace_id = workspace_response.json()["id"]

        project_response = client.post(
            f"/api/v1/workspaces/{workspace_id}/projects",
            json={"name": "Processing Test Project"},
            headers=owner_headers,
        )

        assert project_response.status_code == 201
        project_id = project_response.json()["id"]

        document_content = (
            "Nexora Requirements\\n"
            "The system shall support user registration.\\n"
            "The system shall allow users to create projects.\\n"
        )

        upload_response = client.post(
            f"/api/v1/projects/{project_id}/documents",
            headers=owner_headers,
            files={
                "file": (
                    "requirements.txt",
                    document_content.encode("utf-8"),
                    "text/plain",
                ),
            },
        )

        assert upload_response.status_code == 201
        document_id = upload_response.json()["id"]

        text_url = f"/api/v1/documents/{document_id}/text"
        process_url = f"/api/v1/documents/{document_id}/process"

        # Text must not be available before processing.
        unprocessed_text_response = client.get(
            text_url,
            headers=owner_headers,
        )

        assert unprocessed_text_response.status_code == 409

        # Process the uploaded document.
        process_response = client.post(
            process_url,
            headers=owner_headers,
        )

        assert process_response.status_code == 200

        processed_document = process_response.json()

        assert processed_document["id"] == document_id
        assert processed_document["status"] == "processed"
        assert processed_document["failure_reason"] is None
        assert "user registration" in processed_document["extracted_text"].lower()
        assert "create projects" in processed_document["extracted_text"].lower()

        # Retrieve persisted extracted text.
        text_response = client.get(
            text_url,
            headers=owner_headers,
        )

        assert text_response.status_code == 200
        assert text_response.json()["status"] == "processed"
        assert text_response.json()["extracted_text"] == (
            processed_document["extracted_text"]
        )

        # Outsiders cannot process or retrieve document text.
        outsider_process_response = client.post(
            process_url,
            headers=outsider_headers,
        )

        assert outsider_process_response.status_code == 404

        outsider_text_response = client.get(
            text_url,
            headers=outsider_headers,
        )

        assert outsider_text_response.status_code == 404

        # Unknown document IDs return 404.
        missing_process_response = client.post(
            "/api/v1/documents/999999/process",
            headers=owner_headers,
        )

        assert missing_process_response.status_code == 404

        missing_text_response = client.get(
            "/api/v1/documents/999999/text",
            headers=owner_headers,
        )

        assert missing_text_response.status_code == 404

    finally:
        app.dependency_overrides.clear()
        db_session.close()
        transaction.rollback()
        connection.close()
