"""API v1 — Jobs (Lot T9).

Endpoints pour suivre l'état des tâches d'arrière-plan (traitement de
documents, génération IA, etc.). Les jobs sont stockés en mémoire via
le registre `app.workers.job_state`.
"""
from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.current_user import get_current_user
from app.db.models.project import Project
from app.db.models.user import User
from app.db.session import get_db_session
from app.workers.job_state import get_job, list_jobs

router = APIRouter(prefix="/projects", tags=["jobs"])


class JobRead(BaseModel):
    id: UUID
    project_id: UUID
    name: str
    status: str
    progress: float
    error: str | None = None
    created_at: float
    updated_at: float


@router.get("/{project_id}/jobs", response_model=list[JobRead])
async def list_project_jobs(
    project_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> list[JobRead]:
    """Liste les jobs d'arrière-plan d'un projet."""
    result = await session.execute(
        select(Project).where(Project.id == project_id, Project.owner_id == user.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Projet introuvable.")
    jobs = list_jobs(project_id)
    return [JobRead(**j.__dict__) for j in jobs]


@router.get("/{project_id}/jobs/{job_id}", response_model=JobRead)
async def get_project_job(
    project_id: UUID,
    job_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> JobRead:
    """Récupère le détail d'un job."""
    result = await session.execute(
        select(Project).where(Project.id == project_id, Project.owner_id == user.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Projet introuvable.")
    job = get_job(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job introuvable.")
    return JobRead(**job.__dict__)
