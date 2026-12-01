import os

_postgres_url = os.environ.get("DATABASE_URL", "")
if _postgres_url.startswith("postgresql"):
    os.environ["MIIMS_TEST_POSTGRES_URL"] = _postgres_url

os.environ["APP_ENV"] = "test"
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///:memory:"
os.environ["REDIS_URL"] = "redis://localhost:6379/15"
os.environ["OBJECT_STORAGE_MODE"] = "local"
os.environ["OBJECT_STORAGE_PATH"] = "./data/objects"
os.environ["DEFAULT_LANGUAGE"] = "fr"
os.environ["AUTH_TOKEN_SECRET"] = "test-only-secret-not-for-production"
os.environ["AUTH_TOKEN_TTL_MINUTES"] = "30"

from collections.abc import AsyncIterator

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

from app.bootstrap import build_application
from app.config import get_settings
from app.db.models import Project, User  # noqa: F401
from app.db.models.base import Base
from app.db.session import get_db_session

get_settings.cache_clear()


@pytest.fixture
async def client() -> AsyncIterator[AsyncClient]:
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
        yield http_client
    await session.close()
    await engine.dispose()
