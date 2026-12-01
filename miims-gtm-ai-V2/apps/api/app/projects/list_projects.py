from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.project import Project
from app.db.models.user import User
from app.projects.repository_sql import SqlProjectRepository


async def list_projects(session: AsyncSession, owner: User) -> list[Project]:
    return await SqlProjectRepository(session).list_for_owner(owner.id)
