"""Worker: job_state.py.

Registre simple en mémoire des tâches d'arrière-plan (jobs) lancées par
l'API. Permet au frontend de suivre la progression des opérations asynchrones
(traitement de documents, génération IA, etc.).
"""
from __future__ import annotations

import asyncio
import time
from dataclasses import dataclass, field
from typing import Any
from uuid import UUID, uuid4


@dataclass
class JobInfo:
    id: UUID
    project_id: UUID
    name: str
    status: str = "pending"  # pending | running | completed | failed
    progress: float = 0.0
    created_at: float = field(default_factory=time.time)
    updated_at: float = field(default_factory=time.time)
    error: str | None = None
    result: Any = None


# Registre global en mémoire (clé: job_id UUID)
_JOBS: dict[UUID, JobInfo] = {}


def register_job(project_id: UUID, name: str) -> JobInfo:
    """Crée et enregistre un nouveau job."""
    job = JobInfo(id=uuid4(), project_id=project_id, name=name, status="running")
    _JOBS[job.id] = job
    return job


def update_job(job_id: UUID, *, status: str | None = None, progress: float | None = None,
               error: str | None = None, result: Any = None) -> None:
    job = _JOBS.get(job_id)
    if job is None:
        return
    if status is not None:
        job.status = status
    if progress is not None:
        job.progress = progress
    if error is not None:
        job.error = error
    if result is not None:
        job.result = result
    job.updated_at = time.time()


def get_job(job_id: UUID) -> JobInfo | None:
    return _JOBS.get(job_id)


def list_jobs(project_id: UUID) -> list[JobInfo]:
    return [j for j in _JOBS.values() if j.project_id == project_id]


def clear_jobs(project_id: UUID) -> int:
    """Supprime les jobs terminés/échoués d'un projet. Retourne le nombre supprimé."""
    to_remove = [jid for jid, j in _JOBS.items() if j.project_id == project_id and j.status in ("completed", "failed")]
    for jid in to_remove:
        del _JOBS[jid]
    return len(to_remove)


async def run_with_job(project_id: UUID, name: str, coro) -> JobInfo:
    """Exécute une coroutine en arrière-plan et suit son état via un job."""
    job = register_job(project_id, name)
    task = asyncio.create_task(_run_and_track(job, coro))
    return job


async def _run_and_track(job: JobInfo, coro) -> None:
    try:
        update_job(job.id, status="running", progress=0.5)
        result = await coro
        update_job(job.id, status="completed", progress=1.0, result=result)
    except Exception as e:
        update_job(job.id, status="failed", error=str(e))
