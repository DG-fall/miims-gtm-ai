import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_register_and_login(client: AsyncClient) -> None:
    created = await client.post(
        "/api/v1/auth/register",
        json={"email": "Ada@Example.com", "password": "long-password"},
    )
    assert created.status_code == 201
    body = created.json()
    assert body["email"] == "ada@example.com"
    assert "password" not in body
    assert "password_hash" not in body

    duplicate = await client.post(
        "/api/v1/auth/register",
        json={"email": "ada@example.com", "password": "long-password"},
    )
    assert duplicate.status_code == 409
    assert duplicate.json()["code"] == "EMAIL_ALREADY_REGISTERED"

    logged = await client.post(
        "/api/v1/auth/login",
        json={"email": "ada@example.com", "password": "long-password"},
    )
    assert logged.status_code == 200
    token = logged.json()
    assert token["token_type"] == "bearer"
    assert token["access_token"]

    # Test /api/v1/auth/me with valid token
    me = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token['access_token']}"},
    )
    assert me.status_code == 200
    assert me.json()["email"] == "ada@example.com"

    # Test /api/v1/auth/me with no token
    unauth = await client.get("/api/v1/auth/me")
    assert unauth.status_code == 401

    rejected = await client.post(
        "/api/v1/auth/login",
        json={"email": "ada@example.com", "password": "bad-password"},
    )
    assert rejected.status_code == 401
    assert rejected.json()["code"] == "INVALID_CREDENTIALS"
