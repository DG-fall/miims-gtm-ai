"""Script de seed RBAC : crée un SUPER_ADMIN et un ADMIN pour les tests.

Usage (depuis apps/api/) :
    python seed_rbac.py

Les utilisateurs créés :
  - super@miims.ai  / SuperAdmin123!   (rôle SUPER_ADMIN)
  - admin@miims.ai  / Admin123!        (rôle ADMIN)
"""
import asyncio
import uuid

from app.auth.passwords import hash_password
from app.auth.repository_sql import SqlUserRepository
from app.db.models.user import User
from app.db.session import get_sessionmaker
from app.config import get_settings

get_settings.cache_clear()


async def seed() -> None:
    settings = get_settings()
    print(f"Base de données : {settings.database_url}")

    sessionmaker = get_sessionmaker()
    async with sessionmaker() as session:
        repo = SqlUserRepository(session)

        # ─── SUPER_ADMIN ──────────────────────────────────────────────
        sa_email = "super@miims.ai"
        existing_sa = await repo.get_by_email(sa_email)
        if existing_sa:
            print(f"SUPER_ADMIN déjà présent : {sa_email}")
        else:
            sa = User(
                id=uuid.uuid4(),
                email=sa_email,
                password_hash=hash_password("SuperAdmin123!"),
                role="SUPER_ADMIN",
                is_active=True,
            )
            await repo.add(sa)
            await session.commit()
            print(f"SUPER_ADMIN créé : {sa_email} (id={sa.id})")

        # ─── ADMIN ────────────────────────────────────────────────────
        admin_email = "admin@miims.ai"
        existing_admin = await repo.get_by_email(admin_email)
        if existing_admin:
            print(f"ADMIN déjà présent : {admin_email}")
        else:
            admin = User(
                id=uuid.uuid4(),
                email=admin_email,
                password_hash=hash_password("Admin123!"),
                role="ADMIN",
                organization_id=None,
                is_active=True,
            )
            await repo.add(admin)
            await session.commit()
            print(f"ADMIN créé : {admin_email} (id={admin.id})")


if __name__ == "__main__":
    asyncio.run(seed())
