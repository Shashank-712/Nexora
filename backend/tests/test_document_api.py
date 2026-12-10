
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.dependencies import get_db
from app.core.security.jwt import create_access_token
from app.core.security.password import hash_password
from app.db.session import engine
from app.main import app
from app.models.user import User

client = TestClient(app)


def test_document_upload_list_and_access_control(tmp_path, monkeypatch):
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
            email="document-api-owner@example.com",
            full_name="Document API Owner",
            hashed_password=hash_password("TestPassword123!"),
        )
        outsider = User(
            email="document-api-outsider@example.com",
            full_name="Document API Outsider",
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
            json={"name": "Document API Testing"},
            headers=owner_headers,
        )

        assert workspace_response.status_code == 201
        workspace_id = workspace_response.json()["id"]

        project_response = client.post(
            f"/api/v1/workspaces/{workspace_id}/projects",
            json={"name": "Document Test Project"},
            headers=owner_headers,
        )

        assert project_response.status_code == 201
        project_id = project_response.json()["id"]

        upload_response = client.post(
            f"/api/v1/projects/{project_id}/documents",
            headers=owner_headers,
            files={
                "file": (
                    "requirements.pdf",
                    b"%PDF-1.4\nNexora test requirements\n%%EOF",
                    "application/pdf",
                ),
            },
        )

        assert upload_response.status_code == 201

        document = upload_response.json()

        assert document["project_id"] == project_id
        assert document["uploaded_by_id"] == owner.id
        assert document["original_filename"] == "requirements.pdf"
        assert document["mime_type"] == "application/pdf"
        assert document["file_size"] > 0
        assert len(document["checksum_sha256"]) == 64
        assert document["status"] == "uploaded"
        assert "storage_key" not in document

        document_id = document["id"]

        list_response = client.get(
            f"/api/v1/projects/{project_id}/documents",
            headers=owner_headers,
        )

        assert list_response.status_code == 200
        assert len(list_response.json()) == 1
        assert list_response.json()[0]["id"] == document_id

        metadata_response = client.get(
            f"/api/v1/documents/{document_id}",
            headers=owner_headers,
        )

        assert metadata_response.status_code == 200
        assert metadata_response.json()["id"] == document_id

        outsider_list_response = client.get(
            f"/api/v1/projects/{project_id}/documents",
            headers=outsider_headers,
        )

        assert outsider_list_response.status_code == 404

        outsider_metadata_response = client.get(
            f"/api/v1/documents/{document_id}",
            headers=outsider_headers,
        )

        assert outsider_metadata_response.status_code == 404

        unauthorized_upload_response = client.post(
            f"/api/v1/projects/{project_id}/documents",
            headers=outsider_headers,
            files={
                "file": (
                    "unauthorized.pdf",
                    b"%PDF-1.4\nUnauthorized test\n%%EOF",
                    "application/pdf",
                ),
            },
        )

        assert unauthorized_upload_response.status_code == 404

    finally:
        app.dependency_overrides.clear()
        db_session.close()
        transaction.rollback()
        connection.close()
