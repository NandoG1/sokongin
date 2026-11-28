"""Outgoing email (standard library only): Brevo's HTTPS API when BREVO_API_KEY is set,
otherwise SMTP. Railway blocks outbound SMTP below the Pro plan, so production uses Brevo.

Development mode: when neither is configured the message is printed to the backend terminal
instead, so registration can be tested without an email account.
"""

import json
import logging
import smtplib
import ssl
import urllib.error
import urllib.request
from email.message import EmailMessage
from email.utils import make_msgid

from app.config import get_settings

log = logging.getLogger(__name__)


def send_email(to: str, subject: str, text: str, html: str | None = None) -> None:
    settings = get_settings()
    if not settings.email_enabled:
        bar = "=" * 64
        print(f"\n{bar}\n[DEV EMAIL - BREVO_API_KEY / SMTP_HOST belum diisi, email TIDAK dikirim]\nKe: {to}\nSubjek: {subject}\n\n{text}\n{bar}\n", flush=True)
        return
    try:
        if settings.brevo_api_key:
            _send_brevo(to, subject, text, html)
        else:
            _send_smtp(to, subject, text, html)
    except urllib.error.HTTPError as exc:
        # Brevo says what is wrong in the body (unverified sender, unrecognised IP, bad key...).
        body = exc.read().decode("utf-8", errors="replace")[:500]
        log.error("Brevo rejected the email to %s: HTTP %s %s", to, exc.code, body)
    except Exception:  # noqa: BLE001 - never crash the request because mail failed
        log.exception("Sending email to %s failed", to)


def _send_brevo(to: str, subject: str, text: str, html: str | None) -> None:
    """Brevo transactional email: https://developers.brevo.com/reference/sendtransacemail"""
    settings = get_settings()
    payload = {
        "sender": {"name": "Sokongin", "email": settings.brevo_sender},
        "to": [{"email": to}],
        "subject": subject,
        "textContent": text,
    }
    if html:
        payload["htmlContent"] = html
    req = urllib.request.Request(
        "https://api.brevo.com/v3/smtp/email",
        data=json.dumps(payload).encode(),
        headers={"api-key": settings.brevo_api_key, "accept": "application/json", "content-type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        resp.read()


def _send_smtp(to: str, subject: str, text: str, html: str | None) -> None:
    settings = get_settings()
    msg = EmailMessage()
    msg["From"] = settings.smtp_from or settings.smtp_user
    msg["To"] = to
    msg["Subject"] = subject
    msg["Message-ID"] = make_msgid(domain="sokongin")
    msg.set_content(text)
    if html:
        msg.add_alternative(html, subtype="html")

    context = ssl.create_default_context()
    # port 465 langsung SSL, port lain (biasanya 587) pakai STARTTLS
    if settings.smtp_port == 465:
        with smtplib.SMTP_SSL(settings.smtp_host, settings.smtp_port, context=context, timeout=20) as s:
            if settings.smtp_user:
                s.login(settings.smtp_user, settings.smtp_password)
            s.send_message(msg)
    else:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=20) as s:
            s.starttls(context=context)
            if settings.smtp_user:
                s.login(settings.smtp_user, settings.smtp_password)
            s.send_message(msg)


def verification_email(name: str, code: str, minutes: int) -> tuple[str, str, str]:
    # sapaannya pakai nama depan aja, fallback ke "Anda" kalau namanya kosong
    first = (name.split() or ["Anda"])[0]
    subject = f"{code} adalah kode verifikasi Sokongin Anda"
    text = (
        f"Halo {first},\n\n"
        f"Kode verifikasi akun Sokongin Anda: {code}\n\n"
        f"Kode berlaku {minutes} menit. Jangan berikan kode ini kepada siapa pun, termasuk yang mengaku dari Sokongin.\n\n"
        "Kalau Anda tidak merasa mendaftar di Sokongin, abaikan email ini.\n\n"
        "Salam,\nTim Sokongin"
    )
    spaced = " ".join(code)
    html = f"""<!doctype html><html lang="id"><body style="margin:0;background:#faf9f5;font-family:Arial,Helvetica,sans-serif;color:#12302c">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border:1px solid #dce8e2;border-radius:18px;padding:32px">
<tr><td style="font-size:20px;font-weight:800;color:#0f6b63">sokongin</td></tr>
<tr><td style="padding-top:20px;font-size:16px;line-height:1.6">Halo {first},<br>Masukkan kode ini untuk memverifikasi email akun Sokongin Anda:</td></tr>
<tr><td style="padding:24px 0"><div style="font-size:34px;font-weight:800;letter-spacing:6px;color:#0a3f3a;background:#e0f2ea;border-radius:14px;padding:16px;text-align:center;font-family:Consolas,Menlo,monospace">{spaced}</div></td></tr>
<tr><td style="font-size:14px;line-height:1.6;color:#4b625d">Kode berlaku {minutes} menit. Jangan berikan kode ini kepada siapa pun, termasuk yang mengaku dari Sokongin.<br><br>Kalau Anda tidak merasa mendaftar di Sokongin, abaikan email ini.</td></tr>
</table></td></tr></table></body></html>"""
    return subject, text, html
