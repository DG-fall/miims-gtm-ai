from datetime import datetime, timezone
from typing import Optional
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.linkedin_account import LinkedInAccount


class LinkedInRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_user(self, user_id: UUID) -> LinkedInAccount | None:
        result = await self._session.execute(
            select(LinkedInAccount).where(LinkedInAccount.user_id == user_id)
        )
        return result.scalar_one_or_none()

    async def get_by_user_and_project(self, user_id: UUID, project_id: UUID) -> LinkedInAccount | None:
        result = await self._session.execute(
            select(LinkedInAccount).where(
                LinkedInAccount.user_id == user_id,
                LinkedInAccount.project_id == project_id,
            )
        )
        return result.scalar_one_or_none()

    async def upsert(self, account: LinkedInAccount) -> LinkedInAccount:
        self._session.add(account)
        await self._session.flush()
        await self._session.refresh(account)
        return account

    async def mark_expired(self, account_id: UUID) -> None:
        result = await self._session.execute(
            select(LinkedInAccount).where(LinkedInAccount.id == account_id)
        )
        account = result.scalar_one_or_none()
        if account:
            account.access_token = ""
            await self._session.flush()
