import hashlib
import logging
from pathlib import Path
from uuid import UUID, uuid4

from fastapi import UploadFile
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.concurrency import run_in_threadpool

from app.config import Settings
from app.db.models.document import Document
from app.knowledge.schemas import DocumentRead
from app.ingestion.validate_upload import (
    CHUNK_SIZE,
    validate_upload_content,
    validate_upload_metadata,
)
from app.security.upload_security import (
    DocumentQuotaExceeded,
    InvalidUpload,
    UploadStorageUnavailable,
    UploadTooLarge,
    upload_directory,
)

logger = logging.getLogger(__name__)


async def store_documents(
    project_id: UUID,
    files: list[UploadFile],
    session: AsyncSession,
    settings: Settings,
) -> list[DocumentRead]:
    paths: list[Path] = []
    try:
        if not files:
            raise InvalidUpload("Au moins un fichier est requis.")
        if settings.object_storage_mode != "local":
            raise UploadStorageUnavailable("Ce mode de stockage n'est pas disponible.")
        count = await session.scalar(
            select(func.count()).select_from(Document).where(Document.project_id == project_id)
        )
        if count + len(files) > settings.max_documents_per_project:
            raise DocumentQuotaExceeded("Le quota de documents du projet est dépassé.")
        metadata = [validate_upload_metadata(file.filename, file.content_type) for file in files]
        max_bytes = settings.max_upload_mb * 1024 * 1024
        if any(file.size is not None and file.size > max_bytes for file in files):
            raise UploadTooLarge("La taille maximale par fichier est dépassée.")
        directory = upload_directory(settings.object_storage_path, project_id)
        created = []
        for file, (extension, mime_type) in zip(files, metadata):
            destination = directory / f"{uuid4().hex}{extension}"
            size = 0
            digest = hashlib.sha256()
            with destination.open("xb") as target:
                paths.append(destination)
                while chunk := await file.read(min(CHUNK_SIZE, max_bytes - size + 1)):
                    size += len(chunk)
                    if size > max_bytes:
                        raise UploadTooLarge("La taille maximale par fichier est dépassée.")
                    target.write(chunk)
                    digest.update(chunk)
            if size == 0:
                raise InvalidUpload("Les fichiers vides ne sont pas autorisés.")
            await run_in_threadpool(validate_upload_content, destination, extension, max_bytes)
            created.append(Document(
                project_id=project_id,
                filename=file.filename,
                mime_type=mime_type,
                size_bytes=size,
                status="uploaded",
                storage_path=str(destination),
                sha256=digest.hexdigest(),
            ))
        session.add_all(created)
        await session.flush()
        documents = [DocumentRead.model_validate(document) for document in created]
        await session.commit()
        return documents
    except BaseException as exc:
        try:
            await session.rollback()
        finally:
            for path in paths:
                try:
                    path.unlink(missing_ok=True)
                except OSError:
                    logger.error("Échec du nettoyage d'un fichier uploadé.")
        if isinstance(exc, OSError):
            raise UploadStorageUnavailable("Le stockage des documents est indisponible.") from exc
        raise
