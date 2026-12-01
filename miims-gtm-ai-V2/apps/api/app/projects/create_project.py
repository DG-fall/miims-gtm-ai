from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.common.enums import ProjectStatus
from app.db.models.organization import Organization
from app.db.models.project import Project
from app.db.models.user import User
from app.projects.repository_sql import SqlProjectRepository
from app.projects.schemas import ProjectCreate


async def create_project(session: AsyncSession, owner: User, payload: ProjectCreate) -> Project:
    org_id = None
    if payload.organization:
        slug = payload.organization.strip().lower().replace(" ", "-")
        result = await session.execute(select(Organization).where(Organization.slug == slug))
        org = result.scalar_one_or_none()
        if org is None:
            org = Organization(
                name=payload.organization.strip(),
                slug=slug,
                description=None,
                is_active=True,
            )
            session.add(org)
            await session.flush()
        org_id = org.id

    project = Project(
        owner_id=owner.id,
        organization_id=org_id,
        name=payload.name.strip(),
        product_service=payload.product_service,
        objective=payload.objective,
        target_market=payload.target_market,
        target_customer=payload.target_customer,
        primary_language=payload.primary_language,
        privacy_level=payload.privacy_level,
        status=ProjectStatus.DRAFT,
        ai_model=payload.ai_model,
    )
    session.add(project)
    await session.commit()

    # Recharger avec la relation organization_ref pour éviter le lazy-loading hors session
    result = await session.execute(
        select(Project)
        .where(Project.id == project.id)
        .options(selectinload(Project.organization_ref))
    )
    project = result.scalar_one()
    return project
