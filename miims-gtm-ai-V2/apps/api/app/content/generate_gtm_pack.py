"""Content Factory: generate_gtm_pack.py.

Génère le pack GTM complet (6 assets) à partir de la stratégie et des claims
d'un projet. Les assets sont générés via des templates déterministes qui
utilisent la stratégie validée et les claims vérifiés.
"""
from __future__ import annotations

from app.db.models.claim import Claim
from app.db.models.strategy import Strategy


GTM_ASSET_TEMPLATES = [
    ("VALUE_PROPOSITION", "Proposition de valeur"),
    ("ONE_PAGER", "One-Pager Produit"),
    ("EMAIL", "E-mail de prospection"),
    ("PITCH_DECK", "Pitch Deck"),
    ("SOCIAL_POST", "Posts Réseaux Sociaux"),
    ("LANDING_PAGE", "Landing Page"),
]


def strategy_data(strategy: Strategy | None) -> dict:
    if strategy is None:
        return {}
    return {
        "value_proposition": strategy.value_proposition or "",
        "icp": strategy.icp or "",
        "pain_points": strategy.pain_points or "",
        "benefits": strategy.benefits or "",
        "key_messages": strategy.key_messages or "",
        "objections": strategy.objections or "",
        "cta": strategy.cta or "",
    }


def build_value_proposition(product: str, target: str, s: dict, claims: list[Claim]) -> str:
    proofs = "\n".join(f"- {c.text} ({c.source_ref or 'source'})" for c in claims[:3])
    vp = s.get("value_proposition") or f"{product} aide {target} à atteindre leurs objectifs plus vite."
    benefits = s.get("benefits") or "Gain de temps, meilleure productivité, ROI mesurable."
    cta = s.get("cta") or f"Contactez-nous pour une démo de {product}."
    return f"""# Proposition de valeur — {product}

## Message central
{vp}

## Bénéfices clés
{benefits}

## Preuves
{proofs or '- Données issues des documents du projet.'}

## Appel à l'action
{cta}
"""


def build_one_pager(product: str, target: str, s: dict, claims: list[Claim]) -> str:
    proofs = "\n".join(f"- {c.text} ({c.source_ref or 'source'})" for c in claims[:5])
    return f"""# One-Pager — {product}

## Proposition de valeur
{s.get('value_proposition', f'{product} aide {target} à atteindre leurs objectifs.')}

## Client cible (ICP)
{s.get('icp', target)}

## Problèmes résolus
{s.get('pain_points', 'Processus manuels chronophages, manque de visibilité.')}

## Bénéfices clés
{s.get('benefits', 'Gain de temps, meilleure productivité, ROI mesurable.')}

## Preuves & différentiateurs
{proofs or '- Données issues des documents du projet.'}

## Appel à l'action
{s.get('cta', f'Contactez-nous pour une démo de {product}.')}
"""


def build_email(product: str, target: str, s: dict) -> str:
    return f"""Objet : {s.get('value_proposition', f'{product} pour {target}')[:80]}

Bonjour,

{s.get('pain_points', 'Vous perdez du temps sur des tâches manuelles ?')}

{s.get('benefits', f'{product} vous permet de gagner en efficacité.')}

{s.get('key_messages', 'Résultats mesurables et intégration rapide.')}

{s.get('cta', 'Souhaitez-vous échanger 15 minutes pour en savoir plus ?')}

Cordialement,
Équipe {product}
"""


def build_battle_card(product: str, target: str, s: dict, claims: list[Claim]) -> str:
    proofs = "\n".join(
        f"- {c.text}" for c in claims if c.claim_type in ("PROOF", "PERFORMANCE", "DIFFERENTIATOR")
    )[:5]
    default_messages = "1. Simplicité\n2. Performance\n3. ROI"
    default_objections = "Q: Trop cher ?\nR: ROI prouvé en 12 mois."
    key_messages = s.get("key_messages") or default_messages
    objections = s.get("objections") or default_objections
    return f"""# Battle Card — {product}

## Positionnement
{s.get('value_proposition', f'{product} est la solution pour {target}.')}

## Messages clés
{key_messages}

## Preuves
{proofs or '- Données issues des documents du projet.'}

## Objections & réponses
{objections}

## CTA
{s.get('cta', f'Proposez une démo de {product}.')}
"""


def build_pitch_deck(product: str, target: str, s: dict) -> str:
    return f"""# Pitch Deck — {product}

## Slide 1 — Titre
{product} — {s.get('value_proposition', 'La solution pour ' + target)}

## Slide 2 — Problème
{s.get('pain_points', 'Les équipes perdent du temps sur des tâches manuelles.')}

## Slide 3 — Solution
{s.get('value_proposition', f'{product} automatise et simplifie.')}

## Slide 4 — Marché cible
{s.get('icp', target)}

## Slide 5 — Bénéfices
{s.get('benefits', 'Productivité, visibilité, ROI.')}

## Slide 6 — Preuves
Données issues des documents du projet.

## Slide 7 — CTA
{s.get('cta', f'Lancez-vous avec {product}.')}
"""


def build_landing_page(product: str, target: str, s: dict, claims: list[Claim]) -> str:
    proofs = "\n".join(f"- {c.text}" for c in claims[:4])
    default_benefits = "Gagnez en efficacité dès aujourd'hui."
    benefits = s.get("benefits") or default_benefits
    return f"""# Landing Page — {product}

## H1
{s.get('value_proposition', f'{product} : la solution pour {target}')}

## Sous-titre
{benefits}

## Fonctionnalités & bénéfices
{s.get('key_messages', 'Fonctionnalités clés listées ici.')}

## Preuves sociales
{proofs or 'Résultats vérifiés auprès de nos clients.'}

## CTA
{s.get('cta', f'Commencez votre essai gratuit de {product}.')}
"""


def build_social_post(product: str, target: str, s: dict) -> str:
    vp = s.get("value_proposition", f"{product} transforme la façon dont {target} travaillent.")
    return f"""📢 {product}

{vp[:200]}

✨ {s.get('benefits', 'Des résultats concrets.')[:150]}

🔗 {s.get('cta', 'En savoir plus')}

#{product.replace(' ', '')} #GTM #innovation
"""


BUILDERS = {
    "VALUE_PROPOSITION": build_value_proposition,
    "ONE_PAGER": build_one_pager,
    "EMAIL": build_email,
    "BATTLE_CARD": build_battle_card,
    "PITCH_DECK": build_pitch_deck,
    "LANDING_PAGE": build_landing_page,
    "SOCIAL_POST": build_social_post,
}


def generate_gtm_pack(
    product: str,
    target: str,
    strategy: Strategy | None,
    claims: list[Claim],
) -> list[tuple[str, str, str]]:
    """Génère les assets du pack GTM.

    Retourne une liste de tuples (asset_type, title, content).
    """
    s = strategy_data(strategy)
    results: list[tuple[str, str, str]] = []
    for asset_type, title in GTM_ASSET_TEMPLATES:
        builder = BUILDERS.get(asset_type)
        if builder and asset_type in ("VALUE_PROPOSITION", "ONE_PAGER", "BATTLE_CARD", "LANDING_PAGE"):
            content = builder(product, target, s, claims)
        elif builder:
            content = builder(product, target, s)
        else:
            content = f"# {title} — {product}\n\nÀ personnaliser avec votre stratégie approuvée."
        results.append((asset_type, f"{title} — {product}", content))
    return results
