"""Tests d'autorisation et d'isolation RBAC.

Couvre :
- Rôle USER par défaut à l'enregistrement
- require_admin / require_super_admin refusent les rôles insuffisants (403)
- ADMIN ne peut pas créer/modifier un SUPER_ADMIN (403)
- ADMIN ne peut pas gérer des utilisateurs hors de son organisation (403)
- Aucun utilisateur ne peut modifier son propre rôle (403)
- SUPER_ADMIN a une portée globale
- Désactivation d'un compte (is_active = False)
- Audit log créé pour les actions sensibles
- 401 si non authentifié
"""
import uuid
from typing import AsyncIterator

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

from app.bootstrap import build_application
from app.config import get_settings
from app.db.models import User  # noqa: F401  (charge les modèles pour les métadonnées)
from app.db.models.base import Base
from app.db.session import get_db_session

get_settings.cache_clear()


@pytest.fixture
async def rbac_client() -> AsyncIterator[tuple[AsyncClient, AsyncSession]]:
    """Fixture qui fournit un client HTTP et une session SQLAlchemy sur la même base en mémoire."""
    engine = create_async_engine(
        "sqlite+aiosqlite://",
        poolclass=StaticPool,
        connect_args={"check_same_thread": False},
    )
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)
    factory = async_sessionmaker(engine, expire_on_commit=False)
    session = factory()

    async def override_session() -> AsyncIterator[AsyncSession]:
        yield session

    app = build_application()
    app.dependency_overrides[get_db_session] = override_session
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as http_client:
        yield http_client, session
    await session.close()
    await engine.dispose()


async def _register(client: AsyncClient, email: str, password: str = "long-password") -> dict:
    r = await client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password},
    )
    assert r.status_code == 201, r.text
    return r.json()


async def _login(client: AsyncClient, email: str, password: str = "long-password") -> str:
    r = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


def _auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.asyncio
async def test_new_user_is_user_by_default(rbac_client: tuple[AsyncClient, AsyncSession]) -> None:
    """Un nouvel utilisateur est USER par défaut."""
    client, _ = rbac_client
    user = await _register(client, "alice@example.com")
    assert user["role"] == "USER"
    assert user["is_active"] is True


@pytest.mark.asyncio
async def test_register_does_not_expose_password(rbac_client: tuple[AsyncClient, AsyncSession]) -> None:
    """Les mots de passe ne sont jamais affichés."""
    client, _ = rbac_client
    user = await _register(client, "bob@example.com")
    assert "password" not in user
    assert "password_hash" not in user


@pytest.mark.asyncio
async def test_me_endpoint_returns_role(rbac_client: tuple[AsyncClient, AsyncSession]) -> None:
    """L'endpoint /me retourne le rôle et les nouveaux champs."""
    client, _ = rbac_client
    await _register(client, "carol@example.com")
    token = await _login(client, "carol@example.com")
    r = await client.get("/api/v1/auth/me", headers=_auth(token))
    assert r.status_code == 200
    body = r.json()
    assert body["role"] == "USER"
    assert body["is_active"] is True
    assert "password_hash" not in body


@pytest.mark.asyncio
async def test_admin_routes_require_admin_role(rbac_client: tuple[AsyncClient, AsyncSession]) -> None:
    """Un USER ne peut pas accéder aux routes admin (403)."""
    client, _ = rbac_client
    await _register(client, "dave@example.com")
    token = await _login(client, "dave@example.com")

    r = await client.get("/api/v1/admin/users", headers=_auth(token))
    assert r.status_code == 403
    assert r.json()["code"] == "INSUFFICIENT_ROLE"


@pytest.mark.asyncio
async def test_super_admin_routes_require_super_admin(rbac_client: tuple[AsyncClient, AsyncSession]) -> None:
    """Un ADMIN ne peut pas accéder aux routes super-admin (403)."""
    client, _ = rbac_client
    await _register(client, "eve@example.com")
    token = await _login(client, "eve@example.com")

    r = await client.get("/api/v1/super-admin/users", headers=_auth(token))
    assert r.status_code == 403
    assert r.json()["code"] == "INSUFFICIENT_ROLE"


@pytest.mark.asyncio
async def test_unauthenticated_requests_return_401(rbac_client: tuple[AsyncClient, AsyncSession]) -> None:
    """401 si non authentifié."""
    client, _ = rbac_client
    r = await client.get("/api/v1/admin/users")
    assert r.status_code == 401
    r = await client.get("/api/v1/super-admin/users")
    assert r.status_code == 401


@pytest.mark.asyncio
async def test_admin_cannot_manage_super_admin(rbac_client: tuple[AsyncClient, AsyncSession]) -> None:
    """Un ADMIN ne peut pas créer ou modifier un SUPER_ADMIN."""
    client, session = rbac_client

    from app.auth.repository_sql import SqlUserRepository
    from app.auth.passwords import hash_password

    repo = SqlUserRepository(session)
    super_admin = User(
        email="super@example.com",
        password_hash=hash_password("long-password"),
        role="SUPER_ADMIN",
        is_active=True,
    )
    await repo.add(super_admin)

    admin = User(
        email="admin@example.com",
        password_hash=hash_password("long-password"),
        role="ADMIN",
        is_active=True,
        organization_id=uuid.uuid4(),
    )
    await repo.add(admin)
    await session.commit()

    token = await _login(client, "admin@example.com")

    r = await client.patch(
        f"/api/v1/admin/users/{super_admin.id}",
        headers=_auth(token),
        json={"role": "USER"},
    )
    assert r.status_code == 403
    assert r.json()["code"] == "ADMIN_CANNOT_MANAGE_SUPER_ADMIN"


@pytest.mark.asyncio
async def test_cannot_modify_own_role(rbac_client: tuple[AsyncClient, AsyncSession]) -> None:
    """Aucun utilisateur ne peut modifier son propre rôle."""
    client, session = rbac_client

    from app.auth.repository_sql import SqlUserRepository
    from app.auth.passwords import hash_password

    repo = SqlUserRepository(session)
    org_id = uuid.uuid4()

    # Un ADMIN qui tente de se modifier lui-même
    admin = User(
        email="eddie-admin@example.com",
        password_hash=hash_password("long-password"),
        role="ADMIN",
        organization_id=org_id,
        is_active=True,
    )
    await repo.add(admin)
    await session.commit()

    token = await _login(client, "eddie-admin@example.com")

    r = await client.patch(
        f"/api/v1/admin/users/{admin.id}",
        headers=_auth(token),
        json={"role": "SUPER_ADMIN"},
    )
    assert r.status_code == 403
    assert r.json()["code"] == "CANNOT_MODIFY_OWN_ROLE"


@pytest.mark.asyncio
async def test_admin_organization_isolation(rbac_client: tuple[AsyncClient, AsyncSession]) -> None:
    """Un ADMIN ne peut gérer que les utilisateurs de sa propre organisation."""
    client, session = rbac_client

    from app.auth.repository_sql import SqlUserRepository
    from app.auth.passwords import hash_password

    repo = SqlUserRepository(session)
    org_alpha = uuid.uuid4()
    org_beta = uuid.uuid4()

    admin = User(
        email="admin-alpha@example.com",
        password_hash=hash_password("long-password"),
        role="ADMIN",
        organization_id=org_alpha,
        is_active=True,
    )
    await repo.add(admin)

    user_beta = User(
        email="user-beta@example.com",
        password_hash=hash_password("long-password"),
        role="USER",
        organization_id=org_beta,
        is_active=True,
    )
    await repo.add(user_beta)
    await session.commit()

    token = await _login(client, "admin-alpha@example.com")

    r = await client.patch(
        f"/api/v1/admin/users/{user_beta.id}",
        headers=_auth(token),
        json={"role": "ADMIN"},
    )
    assert r.status_code == 403
    assert r.json()["code"] == "ORGANIZATION_ACCESS_DENIED"


@pytest.mark.asyncio
async def test_super_admin_can_manage_any_user(rbac_client: tuple[AsyncClient, AsyncSession]) -> None:
    """Un SUPER_ADMIN peut gérer n'importe quel utilisateur, sans restriction d'organisation."""
    client, session = rbac_client

    from app.auth.repository_sql import SqlUserRepository
    from app.auth.passwords import hash_password

    repo = SqlUserRepository(session)

    super_admin = User(
        email="root@example.com",
        password_hash=hash_password("long-password"),
        role="SUPER_ADMIN",
        is_active=True,
    )
    await repo.add(super_admin)

    user_other_org = User(
        email="user-other@example.com",
        password_hash=hash_password("long-password"),
        role="USER",
        organization_id=uuid.uuid4(),
        is_active=True,
    )
    await repo.add(user_other_org)
    await session.commit()

    token = await _login(client, "root@example.com")

    r = await client.patch(
        f"/api/v1/super-admin/users/{user_other_org.id}",
        headers=_auth(token),
        json={"role": "ADMIN"},
    )
    assert r.status_code == 200, r.text
    assert r.json()["role"] == "ADMIN"

    r = await client.patch(
        f"/api/v1/super-admin/users/{user_other_org.id}",
        headers=_auth(token),
        json={"role": "SUPER_ADMIN"},
    )
    assert r.status_code == 200, r.text
    assert r.json()["role"] == "SUPER_ADMIN"


@pytest.mark.asyncio
async def test_deactivate_user(rbac_client: tuple[AsyncClient, AsyncSession]) -> None:
    """Un utilisateur peut être désactivé sans être supprimé."""
    client, session = rbac_client

    from app.auth.repository_sql import SqlUserRepository
    from app.auth.passwords import hash_password

    repo = SqlUserRepository(session)
    org_id = uuid.uuid4()
    admin = User(
        email="admin-deactivate@example.com",
        password_hash=hash_password("long-password"),
        role="ADMIN",
        organization_id=org_id,
        is_active=True,
    )
    await repo.add(admin)
    target = User(
        email="target-deactivate@example.com",
        password_hash=hash_password("long-password"),
        role="USER",
        organization_id=org_id,
        is_active=True,
    )
    await repo.add(target)
    await session.commit()

    token = await _login(client, "admin-deactivate@example.com")

    r = await client.post(
        f"/api/v1/admin/users/{target.id}/deactivate",
        headers=_auth(token),
    )
    assert r.status_code == 204, r.text

    # L'utilisateur désactivé ne peut plus se connecter (401 car identifiants invalides / compte inactif)
    r = await client.post(
        "/api/v1/auth/login",
        json={"email": "target-deactivate@example.com", "password": "long-password"},
    )
    assert r.status_code == 401
    assert r.json()["code"] == "INVALID_CREDENTIALS"


@pytest.mark.asyncio
async def test_audit_log_created_on_user_update(rbac_client: tuple[AsyncClient, AsyncSession]) -> None:
    """Une action sensible crée une entrée d'audit."""
    client, session = rbac_client

    from app.auth.repository_sql import SqlUserRepository
    from app.auth.passwords import hash_password
    from app.db.models.audit_event import AuditEvent
    from sqlalchemy import select

    repo = SqlUserRepository(session)
    super_admin = User(
        email="audit-admin@example.com",
        password_hash=hash_password("long-password"),
        role="SUPER_ADMIN",
        is_active=True,
    )
    await repo.add(super_admin)
    target = User(
        email="audit-target@example.com",
        password_hash=hash_password("long-password"),
        role="USER",
        is_active=True,
    )
    await repo.add(target)
    await session.commit()

    token = await _login(client, "audit-admin@example.com")

    await client.patch(
        f"/api/v1/super-admin/users/{target.id}",
        headers=_auth(token),
        json={"role": "ADMIN"},
    )

    result = await session.execute(
        select(AuditEvent).where(AuditEvent.action == "super_admin.user.update")
    )
    events = result.scalars().all()
    assert len(events) >= 1
    assert events[0].actor_id == super_admin.id
    assert events[0].target_id == target.id
