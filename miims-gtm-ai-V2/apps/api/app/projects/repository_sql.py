from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.models.project import Project


class SqlProjectRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def add(self, project: Project) -> Project:
        self._session.add(project)
        await self._session.flush()
        return project

    async def get_by_id(self, project_id: UUID) -> Project | None:
        result = await self._session.execute(
            select(Project)
            .where(Project.id == project_id)
            .options(selectinload(Project.organization_ref))
        )
        return result.scalar_one_or_none()

    async def list_for_owner(self, owner_id: UUID) -> list[Project]:
        result = await self._session.execute(
            select(Project)
            .where(Project.owner_id == owner_id)
            .options(selectinload(Project.organization_ref))
            .order_by(Project.created_at)
        )
        return list(result.scalars().all())

    async def delete(self, project: Project) -> None:
        await self._session.delete(project)
