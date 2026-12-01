"""Seed RBAC : crée les comptes par défaut SUPER_ADMIN et ADMIN s'ils n'existent pas."""

import asyncio

from app.auth.passwords import hash_password
from app.auth.repository_sql import SqlUserRepository
from app.config import get_settings
from app.db.session import get_sessionmaker
from app.db.models.user import User
from app.common.enums import UserRole


async def seed() -> None:
    settings = get_settings()
    print(f"Base de données : {settings.database_url}")

    sessionmaker = get_sessionmaker()
    async with sessionmaker() as session:
        repo = SqlUserRepository(session)

        # ─── SUPER_ADMIN ──────────────────────────────────────────────
        super_admin = await repo.get_by_email("super@miims.ai")
        if super_admin is None:
            super_admin = User(
                email="super@miims.ai",
                password_hash=hash_password("SuperAdmin123!"),
                role=UserRole.SUPER_ADMIN,
                is_active=True,
            )
            await repo.add(super_admin)
            print("SUPER_ADMIN créé : super@miims.ai / SuperAdmin123!")
        else:
            print("SUPER_ADMIN existe déjà : super@miims.ai")

        # ─── ADMIN ────────────────────────────────────────────────────
        admin = await repo.get_by_email("admin@miims.ai")
        if admin is None:
            admin = User(
                email="admin@miims.ai",
                password_hash=hash_password("Admin123!"),
                role=UserRole.ADMIN,
                is_active=True,
            )
            await repo.add(admin)
            print("ADMIN créé : admin@miims.ai / Admin123!")
        else:
            print("ADMIN existe déjà : admin@miims.ai")

        await session.commit()


if __name__ == "__main__":
    asyncio.run(seed())