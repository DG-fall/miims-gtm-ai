"""API v1 — Brand & Terminology (Lot T6)."""
import json
from uuid import UUID
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.auth.current_user import get_current_user
from app.db.models.brand_kit import BrandKit
from app.db.models.terminology_entry import TerminologyEntry
from app.db.models.project import Project
from app.db.models.user import User
from app.db.session import get_db_session

router = APIRouter(prefix="/projects", tags=["brand"])


class BrandKitRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    project_id: UUID
    tone: str
    brand_name: str | None = None
    tagline: str | None = None
    forbidden_words: list[str] = []
    mandatory_terms: list[str] = []
    style_notes: str | None = None
    created_at: datetime
    updated_at: datetime


class BrandKitUpdate(BaseModel):
    tone: str | None = None
    brand_name: str | None = None
    tagline: str | None = None
    forbidden_words: list[str] | None = None
    mandatory_terms: list[str] | None = None
    style_notes: str | None = None


class BrandGenerateRequest(BaseModel):
    model: str | None = None
    prompt: str | None = None


class TerminologyRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    project_id: UUID
    term: str
    preferred: str
    is_forbidden: bool
    context_note: str | None = None
    created_at: datetime


class TerminologyCreate(BaseModel):
    term: str
    preferred: str
    is_forbidden: bool = False
    context_note: str | None = None


def _parse_json_field(value: str | None, default: list) -> list:
    if not value:
        return default
    try:
        parsed = json.loads(value)
        return parsed if isinstance(parsed, list) else default
    except Exception:
        return default


def _to_brand_kit_read(kit: BrandKit) -> BrandKitRead:
    return BrandKitRead(
        id=kit.id,
        project_id=kit.project_id,
        tone=kit.tone,
        brand_name=kit.brand_name,
        tagline=kit.tagline,
        forbidden_words=_parse_json_field(kit.forbidden_words, []),
        mandatory_terms=_parse_json_field(kit.mandatory_terms, []),
        style_notes=kit.style_notes,
        created_at=kit.created_at,
        updated_at=kit.updated_at,
    )


async def _get_project(project_id: UUID, user: User, session: AsyncSession) -> Project:
    result = await session.execute(
        select(Project).where(Project.id == project_id, Project.owner_id == user.id)
    )
    p = result.scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="Projet introuvable.")
    return p


@router.get("/{project_id}/brand", response_model=BrandKitRead)
async def get_brand_kit(
    project_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> BrandKitRead:
    project = await _get_project(project_id, user, session)
    result = await session.execute(
        select(BrandKit).where(BrandKit.project_id == project_id)
    )
    kit = result.scalar_one_or_none()
    if not kit:
        kit = BrandKit(
            project_id=project_id,
            brand_name=project.name,
            tone="professional",
            forbidden_words=json.dumps([]),
            mandatory_terms=json.dumps([]),
        )
        session.add(kit)
        await session.commit()
        await session.refresh(kit)

    return _to_brand_kit_read(kit)


@router.patch("/{project_id}/brand", response_model=BrandKitRead)
async def update_brand_kit(
    project_id: UUID,
    payload: BrandKitUpdate,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> BrandKitRead:
    await _get_project(project_id, user, session)
    result = await session.execute(
        select(BrandKit).where(BrandKit.project_id == project_id)
    )
    kit = result.scalar_one_or_none()
    if not kit:
        kit = BrandKit(project_id=project_id)
        session.add(kit)

    if payload.tone is not None:
        kit.tone = payload.tone
    if payload.brand_name is not None:
        kit.brand_name = payload.brand_name
    if payload.tagline is not None:
        kit.tagline = payload.tagline
    if payload.forbidden_words is not None:
        kit.forbidden_words = json.dumps(payload.forbidden_words)
    if payload.mandatory_terms is not None:
        kit.mandatory_terms = json.dumps(payload.mandatory_terms)
    if payload.style_notes is not None:
        kit.style_notes = payload.style_notes

    await session.commit()
    await session.refresh(kit)
    return _to_brand_kit_read(kit)


@router.post("/{project_id}/brand/generate", response_model=BrandKitRead, status_code=status.HTTP_201_CREATED)
async def generate_brand_kit(
    project_id: UUID,
    payload: BrandGenerateRequest | None = None,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> BrandKitRead:
    from app.brand.generate_brand import generate_brand_kit_from_knowledge
    from app.common.errors import AIProviderError, AIProviderNotConfigured
    from app.db.models.knowledge_item import KnowledgeItem

    project = await _get_project(project_id, user, session)
    requested_model = payload.model if payload else None
    requested_prompt = payload.prompt if payload else None

    # Récupère les Knowledge Items du projet pour le contexte
    ki_result = await session.execute(
        select(KnowledgeItem).where(KnowledgeItem.project_id == project_id)
    )
    knowledge_items = list(ki_result.scalars().all())

    try:
        kit = await generate_brand_kit_from_knowledge(
            project, knowledge_items, model=requested_model, prompt=requested_prompt, session=session
        )
    except (AIProviderNotConfigured, AIProviderError):
        # Fallback : Brand Kit déterministe basé sur les champs projet
        result = await session.execute(
            select(BrandKit).where(BrandKit.project_id == project_id)
        )
        kit = result.scalar_one_or_none()
        if not kit:
            kit = BrandKit(
                project_id=project_id,
                brand_name=project.product_service or project.name,
                tone="professional",
                tagline=f"{project.product_service or project.name} — votre partenaire de confiance",
                forbidden_words=json.dumps([]),
                mandatory_terms=json.dumps([]),
                style_notes="Ton professionnel et accessible. Phrases courtes. Éviter le jargon technique.",
            )
            session.add(kit)
            await session.commit()
            await session.refresh(kit)

    return _to_brand_kit_read(kit)


@router.get("/{project_id}/terminology", response_model=list[TerminologyRead])
async def list_terminology(
    project_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> list[TerminologyRead]:
    await _get_project(project_id, user, session)
    result = await session.execute(
        select(TerminologyEntry)
        .where(TerminologyEntry.project_id == project_id)
        .order_by(TerminologyEntry.term)
    )
    return [TerminologyRead.model_validate(t) for t in result.scalars().all()]


@router.post("/{project_id}/terminology", response_model=TerminologyRead, status_code=status.HTTP_201_CREATED)
async def create_terminology(
    project_id: UUID,
    payload: TerminologyCreate,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> TerminologyRead:
    await _get_project(project_id, user, session)
    entry = TerminologyEntry(project_id=project_id, **payload.model_dump())
    session.add(entry)
    await session.commit()
    await session.refresh(entry)
    return TerminologyRead.model_validate(entry)


@router.delete("/{project_id}/terminology/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_terminology(
    project_id: UUID,
    entry_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> None:
    await _get_project(project_id, user, session)
    result = await session.execute(
        select(TerminologyEntry).where(
            TerminologyEntry.id == entry_id,
            TerminologyEntry.project_id == project_id,
        )
    )
    entry = result.scalar_one_or_none()
    if entry:
        await session.delete(entry)
        await session.commit()
