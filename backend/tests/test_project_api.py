
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.dependencies import get_db
from app.core.security.jwt import create_access_token
from app.core.security.password import hash_password
from app.db.session import engine
from app.main import app
from app.models.user import User
from app.models.workspace import WorkspaceMember

client = TestClient(app)


def test_project_api_crud_and_access_control():
    connection = engine.connect()
    transaction = connection.begin()

    db_session = Session(
        bind=connection,
        join_transaction_mode="create_savepoint",
    )

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    try:
        owner = User(
            email="project-api-owner@example.com",
            full_name="Project API Owner",
            hashed_password=hash_password("TestPassword123!"),
        )
        outsider = User(
            email="project-api-outsider@example.com",
            full_name="Project API Outsider",
            hashed_password=hash_password("TestPassword123!"),
        )

        db_session.add_all([owner, outsider])
        db_session.flush()

        owner_token = create_access_token(str(owner.id))
        outsider_token = create_access_token(str(outsider.id))

        owner_headers = {
            "Authorization": f"Bearer {owner_token}",
        }
        outsider_headers = {
            "Authorization": f"Bearer {outsider_token}",
        }

        workspace_response = client.post(
            "/api/v1/workspaces",
            json={"name": "Nexora Project Testing"},
            headers=owner_headers,
        )

        assert workspace_response.status_code == 201

        workspace_id = workspace_response.json()["id"]

        membership = db_session.get(
            WorkspaceMember,
            (workspace_id, owner.id),
        )

        assert membership is not None
        assert membership.role == "owner"

        create_response = client.post(
            f"/api/v1/workspaces/{workspace_id}/projects",
            json={
                "name": "Nexora Core",
                "description": "Core requirements intelligence platform",
            },
            headers=owner_headers,
        )

        assert create_response.status_code == 201

        project = create_response.json()
        project_id = project["id"]

        assert project["name"] == "Nexora Core"
        assert project["slug"] == "nexora-core"
        assert project["workspace_id"] == workspace_id
        assert project["created_by_id"] == owner.id

        list_response = client.get(
            f"/api/v1/workspaces/{workspace_id}/projects",
            headers=owner_headers,
        )

        assert list_response.status_code == 200
        assert len(list_response.json()) == 1
        assert list_response.json()[0]["id"] == project_id

        get_response = client.get(
            f"/api/v1/projects/{project_id}",
            headers=owner_headers,
        )

        assert get_response.status_code == 200
        assert get_response.json()["id"] == project_id

        outsider_get_response = client.get(
            f"/api/v1/projects/{project_id}",
            headers=outsider_headers,
        )

        assert outsider_get_response.status_code == 404

        outsider_create_response = client.post(
            f"/api/v1/workspaces/{workspace_id}/projects",
            json={"name": "Unauthorized Project"},
            headers=outsider_headers,
        )

        assert outsider_create_response.status_code == 404

        update_response = client.patch(
            f"/api/v1/projects/{project_id}",
            json={
                "name": "Nexora Updated",
                "description": "Updated project description",
                "status": "archived",
            },
            headers=owner_headers,
        )

        assert update_response.status_code == 200
        assert update_response.json()["name"] == "Nexora Updated"
        assert update_response.json()["slug"] == "nexora-updated"
        assert update_response.json()["status"] == "archived"

        outsider_update_response = client.patch(
            f"/api/v1/projects/{project_id}",
            json={"name": "Unauthorized Change"},
            headers=outsider_headers,
        )

        assert outsider_update_response.status_code == 404

        outsider_delete_response = client.delete(
            f"/api/v1/projects/{project_id}",
            headers=outsider_headers,
        )

        assert outsider_delete_response.status_code == 404

        delete_response = client.delete(
            f"/api/v1/projects/{project_id}",
            headers=owner_headers,
        )

        assert delete_response.status_code == 204

        missing_response = client.get(
            f"/api/v1/projects/{project_id}",
            headers=owner_headers,
        )

        assert missing_response.status_code == 404

        unauthorized_response = client.get(
            f"/api/v1/workspaces/{workspace_id}/projects",
        )

        assert unauthorized_response.status_code == 401

    finally:
        app.dependency_overrides.clear()
        db_session.close()
        transaction.rollback()
        connection.close()
