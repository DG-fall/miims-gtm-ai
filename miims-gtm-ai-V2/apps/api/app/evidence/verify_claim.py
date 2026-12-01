"""Evidence / Source-to-Claim: verify_claim.py.

Vérifie si une affirmation (claim) est supportée par des preuves.
Règle d'or : une affirmation sans preuve ne doit PAS être marquée vérifiée.
"""
from __future__ import annotations

import logging

from app.common.enums import ClaimStatus
from app.evidence.find_evidence import EvidenceMatch

logger = logging.getLogger(__name__)

# Seuil au-dessus duquel on considère qu'une preuve supporte le claim
SUPPORT_THRESHOLD = 0.25


def verify_claim(
    claim_text: str,
    evidence: list[EvidenceMatch],
) -> tuple[str, float]:
    """Détermine le statut d'un claim en fonction de ses preuves.

    Retourne (status, confidence).
    - VERIFIED : au moins une preuve avec score >= SUPPORT_THRESHOLD
    - INFERRED : preuves faibles (score < seuil mais > 0)
    - UNSUPPORTED : aucune preuve trouvée
    """
    if not evidence:
        return ClaimStatus.UNSUPPORTED, 0.0

    best_score = max(e.score for e in evidence)
    supporting = [e for e in evidence if e.score >= SUPPORT_THRESHOLD]

    if supporting:
        # La confiance est le score de la meilleure preuve, plafonné
        confidence = min(best_score, 1.0)
        return ClaimStatus.VERIFIED, confidence

    # Preuves trouvées mais trop faibles → considéré comme non vérifié côté frontend
    return ClaimStatus.UNSUPPORTED, best_score
