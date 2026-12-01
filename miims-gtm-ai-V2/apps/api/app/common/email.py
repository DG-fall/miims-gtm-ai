"""Service d'envoi d'email — supporte Resend, Brevo, SMTP."""
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional

import httpx

from app.config import get_settings


class EmailError(Exception):
    """Erreur lors de l'envoi d'email."""
    pass


async def send_email(
    to: str,
    subject: str,
    html: str,
    text: Optional[str] = None,
) -> dict:
    """Envoie un email via le provider configuré (Resend, Brevo, SMTP)."""
    s = get_settings()
    provider = s.email_provider

    if not provider:
        raise EmailError("Aucun provider email configuré (email_provider requis)")

    if not s.email_from:
        raise EmailError("email_from requis dans la configuration")

    if provider == "resend":
        return await _send_via_resend(to, subject, html, text)
    elif provider == "brevo":
        return await _send_via_brevo(to, subject, html, text)
    elif provider == "smtp":
        return _send_via_smtp(to, subject, html, text)
    else:
        raise EmailError(f"Provider email non supporté: {provider}")


async def _send_via_resend(to: str, subject: str, html: str, text: Optional[str]) -> dict:
    s = get_settings()
    if not s.resend_api_key:
        raise EmailError("resend_api_key requis pour provider Resend")

    payload = {
        "from": s.email_from,
        "to": [to],
        "subject": subject,
        "html": html,
    }
    if text:
        payload["text"] = text

    async with httpx.AsyncClient() as client:
        resp = await client.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": f"Bearer {s.resend_api_key}",
                "Content-Type": "application/json",
            },
            json=payload,
            timeout=30,
        )

    if resp.status_code >= 400:
        raise EmailError(f"Erreur Resend: {resp.status_code} {resp.text}")

    return resp.json()


async def _send_via_brevo(to: str, subject: str, html: str, text: Optional[str]) -> dict:
    s = get_settings()
    if not s.brevo_api_key:
        raise EmailError("brevo_api_key requis pour provider Brevo")

    payload = {
        "sender": {"email": s.email_from},
        "to": [{"email": to}],
        "subject": subject,
        "htmlContent": html,
    }
    if text:
        payload["textContent"] = text

    async with httpx.AsyncClient() as client:
        resp = await client.post(
            "https://api.brevo.com/v3/smtp/email",
            headers={
                "api-key": s.brevo_api_key,
                "Content-Type": "application/json",
            },
            json=payload,
            timeout=30,
        )

    if resp.status_code >= 400:
        raise EmailError(f"Erreur Brevo: {resp.status_code} {resp.text}")

    return resp.json()


def _send_via_smtp(to: str, subject: str, html: str, text: Optional[str]) -> dict:
    s = get_settings()
    if not s.smtp_host or not s.smtp_port:
        raise EmailError("smtp_host et smtp_port requis pour provider SMTP")

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = s.email_from
    msg["To"] = to

    if text:
        msg.attach(MIMEText(text, "plain", "utf-8"))
    msg.attach(MIMEText(html, "html", "utf-8"))

    with smtplib.SMTP(s.smtp_host, s.smtp_port) as server:
        if s.smtp_user and s.smtp_password:
            server.login(s.smtp_user, s.smtp_password)
        server.send_message(msg)

    return {"status": "sent", "provider": "smtp"}


def render_email_template(template_name: str, context: dict) -> tuple[str, str]:
    """Rendu simple de templates email (texte + HTML).
    
    Pour l'instant, templates inline. Pourrait être étendu avec Jinja2.
    """
    if template_name == "prospecting":
        return _render_prospecting_email(context)
    elif template_name == "welcome":
        return _render_welcome_email(context)
    else:
        raise EmailError(f"Template inconnu: {template_name}")


def _render_prospecting_email(ctx: dict) -> tuple[str, str]:
    """Template email de prospection."""
    subject = ctx.get("subject", "Opportunité de collaboration")
    html = f"""
<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <p>Bonjour {ctx.get('first_name', '')},</p>
    
    <p>{ctx.get('body', '')}</p>
    
    <p>Cordialement,<br>{ctx.get('sender_name', '')}<br>{ctx.get('sender_company', '')}</p>
</body>
</html>
"""
    text = f"""Bonjour {ctx.get('first_name', '')},

{ctx.get('body', '')}

Cordialement,
{ctx.get('sender_name', '')}
{ctx.get('sender_company', '')}
"""
    return subject, html, text


def _render_welcome_email(ctx: dict) -> tuple[str, str]:
    """Template email de bienvenue."""
    subject = ctx.get("subject", "Bienvenue")
    html = f"""
<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <h2>Bienvenue {ctx.get('first_name', '')} !</h2>
    <p>{ctx.get('body', '')}</p>
    <p>L'équipe {ctx.get('sender_company', '')}</p>
</body>
</html>
"""
    text = f"""Bienvenue {ctx.get('first_name', '')} !

{ctx.get('body', '')}

L'équipe {ctx.get('sender_company', '')}
"""
    return subject, html, text