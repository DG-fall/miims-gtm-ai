from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.user import User
from app.projects.repository_sql import SqlProjectRepository
from app.security.project_access import require_owned_project


async def delete_project(session: AsyncSession, owner: User, project_id: UUID) -> None:
    project = await require_owned_project(session, project_id, owner.id)
    await SqlProjectRepository(session).delete(project)
    await session.commit()
