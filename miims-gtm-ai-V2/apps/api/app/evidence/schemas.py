from pydantic import BaseModel, Field
from uuid import UUID
from app.common.enums import ClaimStatus


class EvidenceRef(BaseModel):
    chunk_id: UUID
    score: float = Field(ge=0, le=1)
    excerpt: str
    relation: str


class ClaimVerification(BaseModel):
    claim_id: UUID
    status: ClaimStatus
    confidence: float = Field(ge=0, le=1)
    evidence: list[EvidenceRef] = []
    numeric_check: str = "NA"
    explanation: str
