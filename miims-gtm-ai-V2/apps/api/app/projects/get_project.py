from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.project import Project
from app.db.models.user import User
from app.security.project_access import require_owned_project


async def get_project(session: AsyncSession, owner: User, project_id: UUID) -> Project:
    return await require_owned_project(session, project_id, owner.id)
