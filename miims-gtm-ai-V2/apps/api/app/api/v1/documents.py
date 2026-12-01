"""API v1 — Documents routes (Lot T3)."""
import asyncio
import hashlib
import logging
from uuid import UUID, uuid4
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.current_user import get_current_user
from app.config import get_settings
from app.db.models.document import Document
from app.db.models.knowledge_item import KnowledgeItem
from app.db.models.project import Project
from app.db.models.user import User
from app.db.session import get_db_session, get_sessionmaker
from app.ingestion.process_document import process_document
from app.knowledge.schemas import DocumentRead, PipelineStatus
from app.workers.job_state import register_job, update_job

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/projects", tags=["documents"])

ALLOWED_MIME = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "text/plain",
    "text/csv",
    "application/json",
}
EXT_TO_MIME = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".txt": "text/plain",
}


async def _get_project_or_404(project_id: UUID, user: User, session: AsyncSession) -> Project:
    result = await session.execute(
        select(Project).where(Project.id == project_id, Project.owner_id == user.id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Projet introuvable.")
    return project


@router.post(
    "/{project_id}/documents",
    response_model=list[DocumentRead],
    status_code=status.HTTP_201_CREATED,
)
async def upload_documents(
    project_id: UUID,
    files: list[UploadFile] = File(...),
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> list[DocumentRead]:
    settings = get_settings()
    await _get_project_or_404(project_id, user, session)

    if not files:
        raise HTTPException(status_code=422, detail="Aucun fichier fourni.")

    max_bytes = settings.max_upload_mb * 1024 * 1024

    count_result = await session.execute(
        select(func.count()).select_from(Document).where(Document.project_id == project_id)
    )
    existing_count = count_result.scalar_one()
    if existing_count + len(files) > settings.max_documents_per_project:
        raise HTTPException(
            status_code=422,
            detail=f"Limite de {settings.max_documents_per_project} documents par projet dépassée.",
        )

    storage_root = Path(settings.object_storage_path) / "uploads"
    project_dir = storage_root / str(project_id)
    project_dir.mkdir(parents=True, exist_ok=True)

    created = []
    written_paths: list[Path] = []
    try:
        for file in files:
            content = await file.read()
            if not content:
                raise HTTPException(status_code=422, detail=f"Fichier vide : {file.filename}.")
            if len(content) > max_bytes:
                raise HTTPException(
                    status_code=422,
                    detail=f"Fichier trop volumineux ({file.filename}) : max {settings.max_upload_mb} Mo.",
                )

            ext = Path(file.filename or "").suffix.lower()
            if ext not in EXT_TO_MIME:
                raise HTTPException(
                    status_code=422,
                    detail=f"Format non supporté ({file.filename}) : PDF, DOCX, PPTX, TXT uniquement.",
                )
            expected_mime = EXT_TO_MIME[ext]
            declared_mime = (file.content_type or "").lower()
            if declared_mime and declared_mime not in ALLOWED_MIME:
                raise HTTPException(
                    status_code=422,
                    detail=f"Type MIME non autorisé ({file.filename}).",
                )
            mime = declared_mime if declared_mime else expected_mime

            sha = hashlib.sha256(content).hexdigest()
            safe_name = f"{uuid4().hex}{ext}"
            dest = project_dir / safe_name
            dest.write_bytes(content)
            written_paths.append(dest)

            doc = Document(
                project_id=project_id,
                filename=file.filename or f"document{ext}",
                mime_type=mime,
                size_bytes=len(content),
                status="uploaded",
                storage_path=str(dest),
                sha256=sha,
            )
            session.add(doc)
            created.append(doc)

        await session.commit()
        for d in created:
            await session.refresh(d)

        # Déclenche le traitement en arrière-plan pour chaque document
        for doc in created:
            asyncio.create_task(_process_in_background(doc.id, project_id))

        return [DocumentRead.model_validate(d) for d in created]
    except HTTPException:
        for p in written_paths:
            p.unlink(missing_ok=True)
        await session.rollback()
        raise


async def _process_in_background(document_id: UUID, project_id: UUID) -> None:
    """Traite un document en arrière-plan avec une nouvelle session DB."""
    job = register_job(project_id, f"process_document:{document_id}")
    sessionmaker = get_sessionmaker()
    async with sessionmaker() as session:
        result = await session.execute(
            select(Document).where(Document.id == document_id)
        )
        doc = result.scalar_one_or_none()
        if doc is None:
            update_job(job.id, status="failed", error="Document introuvable")
            return
        try:
            await process_document(doc, session)
            update_job(job.id, status="completed", progress=1.0)
        except Exception as e:  # noqa: BLE001
            logger.exception("Erreur lors du traitement du document %s", document_id)
            update_job(job.id, status="failed", error=str(e))


@router.get("/{project_id}/documents", response_model=list[DocumentRead])
async def list_documents(
    project_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> list[DocumentRead]:
    await _get_project_or_404(project_id, user, session)
    result = await session.execute(
        select(Document)
        .where(Document.project_id == project_id)
        .order_by(Document.created_at.desc())
    )
    docs = result.scalars().all()
    return [DocumentRead.model_validate(d) for d in docs]


@router.delete("/{project_id}/documents/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    project_id: UUID,
    document_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
):
    """Supprime un document et ses connaissances associées."""
    await _get_project_or_404(project_id, user, session)
    result = await session.execute(
        select(Document).where(Document.id == document_id, Document.project_id == project_id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document introuvable.")
    # Supprime les KnowledgeItems associés au document
    ki_result = await session.execute(
        select(KnowledgeItem).where(KnowledgeItem.document_id == document_id)
    )
    for ki in ki_result.scalars().all():
        await session.delete(ki)
    # Supprime le fichier physique s'il existe
    try:
        Path(doc.storage_path).unlink(missing_ok=True)
    except Exception:
        pass
    await session.delete(doc)
    await session.commit()


@router.get("/{project_id}/pipeline", response_model=PipelineStatus)
async def get_pipeline_status(
    project_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> PipelineStatus:
    await _get_project_or_404(project_id, user, session)
    docs_result = await session.execute(
        select(Document).where(Document.project_id == project_id)
    )
    docs = docs_result.scalars().all()
    ki_result = await session.execute(
        select(func.count()).select_from(KnowledgeItem).where(KnowledgeItem.project_id == project_id)
    )
    ki_count = ki_result.scalar_one()
    return PipelineStatus(
        total_documents=len(docs),
        done=sum(1 for d in docs if d.status == "done"),
        pending=sum(1 for d in docs if d.status in ("pending", "uploaded")),
        processing=sum(1 for d in docs if d.status == "processing"),
        error=sum(1 for d in docs if d.status == "error"),
        knowledge_items_count=ki_count,
    )
