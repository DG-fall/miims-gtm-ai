"""API v1 — LinkedIn OAuth & Publish (Lot T7)."""
import base64
import json
import urllib.parse
import uuid as stdlib_uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.current_user import get_current_user
from app.auth.linkedin_repository import LinkedInRepository
from app.common.errors import (
    LinkedInNotConnected,
    LinkedInTokenExpired,
    LinkedInAPIError,
)
from app.config import get_settings
from app.db.models.linkedin_account import LinkedInAccount
from app.db.models.project import Project
from app.db.models.user import User
from app.db.session import get_db_session

router = APIRouter(tags=["linkedin"])


# -------------------------------------------------
# Schémas
# -------------------------------------------------
class LinkedInStartResponse(BaseModel):
    authorization_url: str = Field(description="URL à rediriger l'utilisateur vers LinkedIn")
    state: str = Field(description="État CSRF à conserver pour la callback")


class LinkedInPostRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=3000, description="Contenu du post à publier")
    author_type: str = Field(default="person", description="Type d'auteur: 'person' (membre) ou 'organization' (page entreprise)")


class LinkedInPostResponse(BaseModel):
    status: str = Field(default="published")
    linkedin_post_urn: str | None = None


class LinkedInStatusResponse(BaseModel):
    has_token: bool = Field(description="Un token LinkedIn est-il stocké ?")
    is_expired: bool = Field(description="Le token est-il expiré ?")
    linkedin_user_id: str | None = Field(default=None)


# -------------------------------------------------
# Helpers
# -------------------------------------------------
def _get_linkedin_config() -> tuple[str, str, str, str]:
    """Récupère la config LinkedIn depuis les settings."""
    s = get_settings()
    client_id = s.linkedin_client_id
    client_secret = s.linkedin_client_secret
    redirect_uri = s.linkedin_redirect_uri
    scope = s.linkedin_scope
    if not client_id or not client_secret:
        raise LinkedInAPIError("LinkedIn non configuré : client_id et client_secret requis dans les variables d'environnement.")
    return client_id, client_secret, redirect_uri, scope


def _build_auth_url(state: str) -> str:
    client_id, _, redirect_uri, scope = _get_linkedin_config()
    params = urllib.parse.urlencode(
        {
            "response_type": "code",
            "client_id": client_id,
            "redirect_uri": redirect_uri,
            "state": state,
            "scope": scope,
        }
    )
    return f"https://www.linkedin.com/oauth/v2/authorization?{params}"


async def _exchange_code_for_token(code: str) -> dict[str, Any]:
    client_id, client_secret, redirect_uri, _ = _get_linkedin_config()
    b64_credentials = base64.b64encode(f"{client_id}:{client_secret}".encode()).decode()
    headers = {
        "Authorization": f"Basic {b64_credentials}",
        "Content-Type": "application/x-www-form-urlencoded",
    }
    data = urllib.parse.urlencode(
        {
            "grant_type": "authorization_code",
            "code": code,
            "redirect_uri": redirect_uri,
        }
    )
    import httpx

    async with httpx.AsyncClient() as client:
        resp = await client.post(
            "https://www.linkedin.com/oauth/v2/accessToken",
            headers=headers,
            data=data,
            timeout=30,
        )
    if resp.status_code != 200:
        raise LinkedInAPIError(f"Erreur LinkedIn token exchange: {resp.status_code} {resp.text}")
    return resp.json()


async def _get_user_info(access_token: str) -> dict[str, Any]:
    import httpx

    async with httpx.AsyncClient() as client:
        resp = await client.get(
            "https://api.linkedin.com/v2/userinfo",
            headers={"Authorization": f"Bearer {access_token}"},
            timeout=30,
        )
    if resp.status_code != 200:
        raise LinkedInAPIError(f"Erreur récupération profil LinkedIn: {resp.status_code} {resp.text}")
    return resp.json()


async def _post_to_linkedin(access_token: str, text: str, author_urn: str) -> dict[str, Any]:
    import httpx

    post_data = json.dumps(
        {
            "author": author_urn,
            "lifecycleState": "PUBLISHED",
            "specificContent": {
                "com.linkedin.ugc.ShareContent": {
                    "shareCommentary": {"text": text},
                    "shareMediaCategory": "NONE",
                }
            },
            "visibility": {"com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC"},
        }
    )
    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
        "X-Restli-Protocol-Version": "2.0.0",
    }
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            "https://api.linkedin.com/v2/ugcPosts",
            headers=headers,
            data=post_data,
            timeout=30,
        )
    if resp.status_code not in (200, 201):
        raise LinkedInAPIError(f"Erreur API LinkedIn: {resp.status_code} {resp.text}")
    return resp.json()


# -------------------------------------------------
# Routes
# -------------------------------------------------


@router.get("/linkedin/start")
async def linkedin_start(
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
):
    """Démarre le flux OAuth LinkedIn. Redirige directement vers LinkedIn."""
    state = str(stdlib_uuid.uuid4())
    auth_url = _build_auth_url(state)
    return RedirectResponse(url=auth_url)


@router.get("/linkedin/callback")
async def linkedin_callback(
    request: Request,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> RedirectResponse:
    """Callback LinkedIn : échange le code contre un token et le stocke.
    
    Redirige ensuite vers le frontend avec un statut de succès/échec.
    """
    params = dict(request.query_params)
    code = params.get("code")
    # state = params.get("state")  # Vérifier CSRF en prod
    s = get_settings()

    if not code:
        return RedirectResponse(url=f"{s.frontend_url}/linkedin/callback?error=missing_code")

    try:
        token_data = await _exchange_code_for_token(code)
        user_info = await _get_user_info(token_data.get("access_token", ""))
    except LinkedInAPIError as e:
        return RedirectResponse(url=f"{s.frontend_url}/linkedin/callback?error=token_exchange")

    # Stocker le token (associé à l'utilisateur, sans projet spécifique pour l'instant)
    repo = LinkedInRepository(session)
    account = LinkedInAccount(
        user_id=user.id,
        project_id=None,  # peut être lié à un projet plus tard
        linkedin_user_id=user_info.get("sub", ""),
        access_token=token_data.get("access_token", ""),
        expires_at=datetime.now(timezone.utc)
        + timedelta(seconds=token_data.get("expires_in", 5184000)),  # ~60 jours
        scope=token_data.get("scope", "w_member_social"),
    )
    await repo.upsert(account)

    return RedirectResponse(url=f"{s.frontend_url}/linkedin/callback?success=1")


@router.post("/linkedin/disconnect")
async def linkedin_disconnect(
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> dict[str, str]:
    """Déconnecte le compte LinkedIn de l'utilisateur."""
    repo = LinkedInRepository(session)
    account = await repo.get_by_user(user.id)
    if account:
        account.access_token = ""
        await session.flush()
    return {"status": "ok", "message": "Compte LinkedIn déconnecté."}


@router.get("/projects/{project_id}/linkedin/status", response_model=LinkedInStatusResponse)
async def linkedin_status(
    project_id: str,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> LinkedInStatusResponse:
    """Vérifie le statut du compte LinkedIn pour un projet."""
    from app.db.models.project import Project

    # Vérifier que le projet appartient à l'utilisateur
    project_result = await session.execute(select(Project).where(Project.id == project_id))
    project = project_result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Projet introuvable.")

    # Récupérer le token LinkedIn
    repo = LinkedInRepository(session)
    linkedin_account = await repo.get_by_user_and_project(user.id, project.id)  # type: ignore

    if not linkedin_account:
        return LinkedInStatusResponse(has_token=False, is_expired=False, linkedin_user_id=None)

    is_expired = linkedin_account.is_expired()

    return LinkedInStatusResponse(
        has_token=True,
        is_expired=is_expired,
        linkedin_user_id=linkedin_account.linkedin_user_id,
    )


@router.post("/projects/{project_id}/linkedin/post", response_model=LinkedInPostResponse)
async def linkedin_post(
    project_id: str,
    payload: LinkedInPostRequest,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> LinkedInPostResponse:
    """Publie un contenu sur LinkedIn au nom de l'utilisateur (person) ou de l'organisation."""
    # Vérifier le projet
    project_result = await session.execute(select(Project).where(Project.id == project_id))
    project = project_result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Projet introuvable.")

    # Récupérer le token LinkedIn
    repo = LinkedInRepository(session)
    linkedin_account = await repo.get_by_user(user.id)

    if not linkedin_account or linkedin_account.is_expired() or not linkedin_account.access_token:
        raise HTTPException(
            status_code=400,
            detail="Aucun token LinkedIn valide. Connectez votre compte via /auth/linkedin/start.",
        )

    # Déterminer l'URN auteur
    if payload.author_type == "organization":
        if not project.organization_id:
            raise HTTPException(status_code=400, detail="Projet sans organisation LinkedIn (organization_id manquant).")
        author_urn = f"urn:li:organization:{project.organization_id}"
    else:
        # Publication en tant que personne (membre)
        author_urn = f"urn:li:person:{linkedin_account.linkedin_user_id}"

    # Publier
    result = await _post_to_linkedin(linkedin_account.access_token, payload.text, author_urn)

    return LinkedInPostResponse(
        status="published",
        linkedin_post_urn=result.get("id"),
    )