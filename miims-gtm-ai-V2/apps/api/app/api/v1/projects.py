from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.audit_service import log_audit_event
from app.auth.current_user import get_current_user
from app.db.models.user import User
from app.db.session import get_db_session
from app.projects.create_project import create_project
from app.projects.delete_project import delete_project
from app.projects.get_project import get_project
from app.projects.list_projects import list_projects
from app.projects.schemas import ProjectCreate, ProjectRead, ProjectUpdate
from app.projects.update_project import update_project

router = APIRouter(prefix="/projects", tags=["projects"])


def _project_to_read(project) -> ProjectRead:
    """Convertit un modèle Project en ProjectRead avec le nom de l'organisation."""
    return ProjectRead(
        id=project.id,
        owner_id=project.owner_id,
        name=project.name,
        organization_id=project.organization_id,
        organization=project.organization_ref.name if project.organization_ref else None,
        product_service=project.product_service,
        objective=project.objective,
        target_market=project.target_market,
        target_customer=project.target_customer,
        primary_language=project.primary_language,
        privacy_level=project.privacy_level,
        status=project.status,
        ai_model=project.ai_model,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


@router.get("", response_model=list[ProjectRead])
async def list_projects_route(
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> list[ProjectRead]:
    projects = await list_projects(session, user)
    return [_project_to_read(p) for p in projects]


@router.post("", response_model=ProjectRead, status_code=status.HTTP_201_CREATED)
async def create_project_route(
    payload: ProjectCreate,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> ProjectRead:
    project = await create_project(session, user, payload)
    await log_audit_event(
        session,
        actor_id=user.id,
        action="project.create",
        target_type="project",
        target_id=project.id,
        details=f"name={project.name}, organization_id={project.organization_id}, owner_id={project.owner_id}",
    )
    await session.commit()
    return _project_to_read(project)


@router.get("/{project_id}", response_model=ProjectRead)
async def get_project_route(
    project_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> ProjectRead:
    project = await get_project(session, user, project_id)
    return _project_to_read(project)


@router.patch("/{project_id}", response_model=ProjectRead)
async def update_project_route(
    project_id: UUID,
    payload: ProjectUpdate,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> ProjectRead:
    project = await update_project(session, user, project_id, payload)
    await log_audit_event(
        session,
        actor_id=user.id,
        action="project.update",
        target_type="project",
        target_id=project.id,
        details=f"name={project.name}, status={project.status}, ai_model={project.ai_model}",
    )
    await session.commit()
    return _project_to_read(project)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project_route(
    project_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> None:
    await delete_project(session, user, project_id)
    await log_audit_event(
        session,
        actor_id=user.id,
        action="project.delete",
        target_type="project",
        target_id=project_id,
        details="Projet supprimé.",
    )
    await session.commit()
