import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from pathlib import Path
from typing import Any, Dict

from jinja2 import Environment, FileSystemLoader, select_autoescape
from fastapi import BackgroundTasks

from app.core.config import settings

logger = logging.getLogger(__name__)

# ─── Jinja2 template env ─────────────────────────────────────────────
TEMPLATES_DIR = Path(__file__).parent.parent / "templates" / "emails"
jinja_env = Environment(
    loader=FileSystemLoader(str(TEMPLATES_DIR)),
    autoescape=select_autoescape(["html"]),
)


def _render_template(template_name: str, context: Dict[str, Any]) -> str:
    """Render a Jinja2 HTML email template."""
    context.setdefault("frontend_url", settings.FRONTEND_URL)
    context.setdefault("brand_name", settings.EMAILS_FROM_NAME)
    template = jinja_env.get_template(template_name)
    return template.render(**context)


def _send_smtp(to: str, subject: str, html_body: str) -> None:
    """Send an email over SMTP (TLS). Raises on failure."""
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"{settings.EMAILS_FROM_NAME} <{settings.EMAILS_FROM_EMAIL}>"
    msg["To"] = to
    msg.attach(MIMEText(html_body, "html", "utf-8"))

    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
        server.ehlo()
        server.starttls()
        server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        server.sendmail(settings.EMAILS_FROM_EMAIL, to, msg.as_string())


def send_email(to: str, subject: str, template: str, context: Dict[str, Any]) -> None:
    """
    Render and send an HTML email.
    Logs errors — never raises so as not to block the API request.
    """
    if not settings.EMAILS_ENABLED:
        logger.info(f"[EMAIL] Disabled — would send «{subject}» to {to}")
        return

    try:
        html = _render_template(template, context)
        _send_smtp(to, subject, html)
        logger.info(f"[EMAIL] Sent «{subject}» to {to}")
    except Exception as exc:
        logger.error(f"[EMAIL] Failed to send «{subject}» to {to}: {exc}")


def queue_email(
    bg: BackgroundTasks,
    to: str,
    subject: str,
    template: str,
    context: Dict[str, Any],
) -> None:
    """Add an email send task to FastAPI BackgroundTasks."""
    bg.add_task(send_email, to, subject, template, context)
