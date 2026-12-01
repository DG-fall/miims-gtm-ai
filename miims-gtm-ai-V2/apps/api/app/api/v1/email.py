"""API v1 — Email sending."""
from pydantic import BaseModel, EmailStr, Field
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.current_user import get_current_user
from app.common.email import EmailError, send_email, render_email_template
from app.db.models.user import User
from app.db.session import get_db_session

router = APIRouter(prefix="/email", tags=["email"])


class SendEmailRequest(BaseModel):
    to: EmailStr = Field(description="Destinataire")
    subject: str = Field(..., min_length=1, max_length=200)
    html: str = Field(..., min_length=1)
    text: str | None = Field(default=None, description="Version texte alternative")


class SendEmailResponse(BaseModel):
    status: str = Field(default="sent")
    provider: str
    message_id: str | None = None


class SendTemplateEmailRequest(BaseModel):
    to: EmailStr = Field(description="Destinataire")
    template: str = Field(..., description="Nom du template: 'prospecting', 'welcome'")
    context: dict = Field(..., description="Variables pour le template")


@router.post("/send", response_model=SendEmailResponse)
async def send_email_endpoint(
    payload: SendEmailRequest,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> SendEmailResponse:
    """Envoie un email brut (HTML + texte)."""
    try:
        result = await send_email(
            to=payload.to,
            subject=payload.subject,
            html=payload.html,
            text=payload.text,
        )
        return SendEmailResponse(
            status="sent",
            provider=result.get("provider", "unknown"),
            message_id=result.get("id") or result.get("messageId"),
        )
    except EmailError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Erreur envoi email: {e}")


@router.post("/send-template", response_model=SendEmailResponse)
async def send_template_email(
    payload: SendTemplateEmailRequest,
    session: AsyncSession = Depends(get_db_session),
    user: User = Depends(get_current_user),
) -> SendEmailResponse:
    """Envoie un email à partir d'un template prédéfini."""
    try:
        subject, html, text = render_email_template(payload.template, payload.context)
        result = await send_email(
            to=payload.to,
            subject=subject,
            html=html,
            text=text,
        )
        return SendEmailResponse(
            status="sent",
            provider=result.get("provider", "unknown"),
            message_id=result.get("id") or result.get("messageId"),
        )
    except EmailError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Erreur envoi email: {e}")