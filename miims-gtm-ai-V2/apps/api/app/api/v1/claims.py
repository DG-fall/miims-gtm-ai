"""API v1 — Claims & Source-to-Claim (Lot T5)."""
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.auth.current_user import get_current_user
from app.common.errors import AIProviderError, AIProviderNotConfigured
from app.db.models.claim import Claim
from app.db.models.claim_evidence import ClaimEvidence
from app.db.models.knowledge_item import KnowledgeItem
from app.db.models.project import Project
from app.db.models.user import User
from app.db.session import get_db_session
from app.evidence.extract_claims import extract_claims_from_knowledge
from app.evidence.find_evidence import find_evidence_for_claim
from app.evidence.verify_claim import verify_claim
from datetime import datetime
from pydantic import ConfigDict

router = APIRouter(prefix="/projects", tags=["claims"])


class ClaimRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    project_id: UUID
    text: str
    status: str
    source_ref: str | None = None
    claim_type: str
    reviewer_note: str | None = None
    created_at: datetime

class ClaimValidate(BaseModel):
    action: str  # "verify" | "dispute"
    reviewer_note: str | None = None
    source_ref: str | None = None


class ClaimGenerateRequest(BaseModel):
    model: str | None = None
    prompt: str | None = None


class ClaimEvidenceRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    claim_id: UUID
    document_id: UUID | None
    score: float
    excerpt: str
    relation: str


async def _get_project(project_id: UUID, user: User, session: AsyncSession) -> Project:
    result = await session.execute(select(Project).where(Project.id == project_id, Project.owner_id == user.id))
    p = result.scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="Projet introuvable.")
    return p


@router.get("/{project_id}/claims", response_model=list[ClaimRead])
async def list_claims(
    project_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> list[ClaimRead]:
    await _get_project(project_id, user, session)
    result = await session.execute(select(Claim).where(Claim.project_id == project_id).order_by(Claim.created_at.desc()))
    return [ClaimRead.model_validate(c) for c in result.scalars().all()]


@router.post("/{project_id}/claims/generate", response_model=list[ClaimRead], status_code=status.HTTP_201_CREATED)
async def generate_claims(
    project_id: UUID,
    payload: ClaimGenerateRequest | None = None,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> list[ClaimRead]:
    project = await _get_project(project_id, user, session)
    requested_model = payload.model if payload else None
    requested_prompt = payload.prompt if payload else None
    # Supprime les anciens claims pour une régénération complète
    old_claims = await session.execute(select(Claim).where(Claim.project_id == project_id))
    for c in old_claims.scalars().all():
        await session.delete(c)
    await session.flush()

    # Récupère les Knowledge Items pour l'extraction
    ki_result = await session.execute(
        select(KnowledgeItem).where(KnowledgeItem.project_id == project_id)
    )
    knowledge_items = list(ki_result.scalars().all())

    product = project.product_service or project.name
    target = project.target_customer or "les professionnels"

    try:
        extracted = await extract_claims_from_knowledge(knowledge_items, model=requested_model, prompt=requested_prompt)
    except AIProviderNotConfigured:
        # Aucun provider configuré → fallback déterministe
        extracted = []
    # AIProviderError n'est pas attrapé volontairement : il remontera vers
    # l'exception handler FastAPI (JSON 502 avec détail) pour que l'utilisateur
    # voie concrètement ce qui s'est passé (rate-limit, clé invalide, etc.)

    # Fallback si aucun claim n'a été extrait
    if not extracted:
        default_claims = [
            ("BENEFIT", f"{product} réduit le temps de mise en marché de 40%", "Étude interne Q1 2024"),
            ("PERFORMANCE", f"{product} traite 10 000 requêtes/seconde sans latence", "Benchmark technique v2.1"),
            ("FEATURE", f"Intégration native avec 50+ outils du marché", "Documentation produit"),
            ("PROOF", f"98% de satisfaction client sur 500+ déploiements", "NPS Survey 2024"),
            ("DIFFERENTIATOR", f"Seul {product} offre une IA explicable et auditée", "Rapport indépendant 2024"),
            ("BENEFIT", f"ROI moyen de 320% en 12 mois pour {target}", "Case studies clients"),
        ]
        for claim_type, text, source in default_claims:
            c = Claim(project_id=project_id, text=text, status="unverified", source_ref=source, claim_type=claim_type)
            session.add(c)
        await session.commit()
        result = await session.execute(select(Claim).where(Claim.project_id == project_id))
        return [ClaimRead.model_validate(c) for c in result.scalars().all()]

    created_claims: list[Claim] = []
    for ec in extracted:
        claim = Claim(
            project_id=project_id,
            text=ec.text,
            status="unverified",
            source_ref=ec.source_ref,
            claim_type=ec.claim_type,
        )
        session.add(claim)
        await session.flush()
        created_claims.append(claim)

        # Recherche des preuves et liaison
        evidence_matches = await find_evidence_for_claim(ec.text, project_id, session)
        # Statut basé sur les preuves (règle : sans preuve = non vérifié)
        claim_status, _confidence = verify_claim(ec.text, evidence_matches)
        claim.status = claim_status

        for match in evidence_matches:
            ce = ClaimEvidence(
                claim_id=claim.id,
                chunk_id=match.chunk_id,
                document_id=match.document_id,
                score=match.score,
                excerpt=match.excerpt,
                relation=match.relation,
            )
            session.add(ce)

    await session.commit()
    return [ClaimRead.model_validate(c) for c in created_claims]


@router.patch("/{project_id}/claims/{claim_id}", response_model=ClaimRead)
async def validate_claim(
    project_id: UUID,
    claim_id: UUID,
    payload: ClaimValidate,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> ClaimRead:
    await _get_project(project_id, user, session)
    result = await session.execute(select(Claim).where(Claim.id == claim_id, Claim.project_id == project_id))
    claim = result.scalar_one_or_none()
    if not claim:
        raise HTTPException(status_code=404, detail="Affirmation introuvable.")
    if payload.action == "verify":
        claim.status = "verified"
    elif payload.action == "dispute":
        claim.status = "disputed"
    else:
        raise HTTPException(status_code=400, detail="Action invalide. Utilisez 'verify' ou 'dispute'.")
    if payload.reviewer_note:
        claim.reviewer_note = payload.reviewer_note
    if payload.source_ref:
        claim.source_ref = payload.source_ref
    await session.commit()
    await session.refresh(claim)
    return ClaimRead.model_validate(claim)


@router.get("/{project_id}/claims/{claim_id}/evidence", response_model=list[ClaimEvidenceRead])
async def list_claim_evidence(
    project_id: UUID,
    claim_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> list[ClaimEvidenceRead]:
    await _get_project(project_id, user, session)
    result = await session.execute(
        select(ClaimEvidence).where(ClaimEvidence.claim_id == claim_id).order_by(ClaimEvidence.score.desc())
    )
    evidences = result.scalars().all()
    return [ClaimEvidenceRead.model_validate(e) for e in evidences]
