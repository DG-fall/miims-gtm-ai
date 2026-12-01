import pytest
from httpx import AsyncClient


async def _token(client: AsyncClient, email: str) -> str:
    created = await client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "long-password"},
    )
    assert created.status_code == 201
    logged = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "long-password"},
    )
    assert logged.status_code == 200
    return logged.json()["access_token"]


def _auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.asyncio
async def test_project_crud_is_limited_to_the_owner(client: AsyncClient) -> None:
    owner = await _token(client, "owner@example.com")
    other = await _token(client, "other@example.com")

    created = await client.post(
        "/api/v1/projects",
        headers=_auth(owner),
        json={"name": "  Projet alpha  ", "organization": "MIIMS"},
    )
    assert created.status_code == 201
    project = created.json()
    assert project["name"] == "Projet alpha"
    assert project["status"] == "DRAFT"
    assert project["organization"] == "MIIMS"
    assert "password" not in project
    project_id = project["id"]

    listing = await client.get("/api/v1/projects", headers=_auth(owner))
    assert listing.status_code == 200
    assert [item["id"] for item in listing.json()] == [project_id]

    hidden = await client.get("/api/v1/projects", headers=_auth(other))
    assert hidden.status_code == 200
    assert hidden.json() == []

    owned = await client.get(f"/api/v1/projects/{project_id}", headers=_auth(owner))
    assert owned.status_code == 200
    assert owned.json()["id"] == project_id

    denied = await client.get(f"/api/v1/projects/{project_id}", headers=_auth(other))
    assert denied.status_code == 403
    assert denied.json()["code"] == "PROJECT_ACCESS_DENIED"

    missing = await client.get(
        "/api/v1/projects/00000000-0000-0000-0000-000000000000",
        headers=_auth(owner),
    )
    assert missing.status_code == 404
    assert missing.json()["code"] == "PROJECT_NOT_FOUND"

    invalid = await client.patch(
        f"/api/v1/projects/{project_id}",
        headers=_auth(owner),
        json={"status": "NOT_A_STATUS"},
    )
    assert invalid.status_code == 422
    assert invalid.json()["code"] == "VALIDATION_ERROR"

    updated = await client.patch(
        f"/api/v1/projects/{project_id}",
        headers=_auth(owner),
        json={"status": "REVIEW", "target_customer": "Acheteurs industriels"},
    )
    assert updated.status_code == 200
    assert updated.json()["status"] == "REVIEW"
    assert updated.json()["target_customer"] == "Acheteurs industriels"

    denied_update = await client.patch(
        f"/api/v1/projects/{project_id}",
        headers=_auth(other),
        json={"name": "Pris"},
    )
    assert denied_update.status_code == 403
    assert denied_update.json()["code"] == "PROJECT_ACCESS_DENIED"

    denied_delete = await client.delete(
        f"/api/v1/projects/{project_id}",
        headers=_auth(other),
    )
    assert denied_delete.status_code == 403

    deleted = await client.delete(f"/api/v1/projects/{project_id}", headers=_auth(owner))
    assert deleted.status_code == 204

    gone = await client.get(f"/api/v1/projects/{project_id}", headers=_auth(owner))
    assert gone.status_code == 404
    assert gone.json()["code"] == "PROJECT_NOT_FOUND"


@pytest.mark.asyncio
async def test_projects_require_a_token(client: AsyncClient) -> None:
    response = await client.get("/api/v1/projects")
    assert response.status_code == 401
    assert response.json()["code"] == "INVALID_TOKEN"
