"""GTM Strategy: schemas.py."""
from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field

class StrategyRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    project_id: UUID
    version: int
    status: str
    value_proposition: str | None = None
    icp: str | None = None
    key_messages: str | None = None
    pain_points: str | None = None
    benefits: str | None = None
    objections: str | None = None
    cta: str | None = None
    approved_by: str | None = None
    rejection_reason: str | None = None
    created_at: datetime
    updated_at: datetime

class StrategyApprovalRequest(BaseModel):
    action: str  # "approve" | "reject"
    rejection_reason: str | None = None


# Schéma de sortie structurée pour le LLM
class GeneratedStrategy(BaseModel):
    """Stratégie GTM générée par IA, validée par Pydantic."""
    value_proposition: str = Field(..., description="Proposition de valeur principale, 1-2 phrases.")
    icp: str = Field(..., description="Profil client idéal (ICP) : secteur, taille, rôle, douleurs.")
    pain_points: str = Field(..., description="3 à 5 points de douleur principaux du client cible.")
    benefits: str = Field(..., description="3 à 5 bénéfices clés pour le client.")
    key_messages: str = Field(..., description="3 à 5 messages clés à délivrer.")
    objections: str = Field(..., description="3 à 5 objections potentielles et leurs réponses.")
    cta: str = Field(..., description="Call-to-action principal, clair et actionnable.")

