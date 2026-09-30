import os
import re
import ipaddress
import logging
import httpx
from html import escape
from html.parser import HTMLParser
from urllib.parse import urlparse

logger = logging.getLogger("crm.email")

# Emergent managed email proxy — constant, never from env.
EMAIL_BASE_URL = "https://integrations.emergentagent.com"
EMAIL_KEY = os.environ["EMERGENT_EMAIL_KEY"]
EMAIL_FROM_NAME = os.environ["EMAIL_FROM_NAME"]
EMAIL_REPLY_TO = os.environ.get("EMAIL_REPLY_TO")

_SHORTENERS = ("bit.ly", "tinyurl.com", "t.co", "is.gd", "cutt.ly", "goo.gl", "rebrand.ly")
_CRED_ASK = ("reply with your password", "reply with the code", "send your password", "cvv",
             "send us your password", "enter your password below", "confirm your card number",
             "your full card number", "seed phrase", "recovery phrase", "verify your card",
             "social security number", "confirm your bank details")
_HOSTISH = re.compile(r"\b(?:https?://)?((?:[a-z0-9-]+\.)+[a-z]{2,})", re.I)


def _host_ok(host: str) -> bool:
    if not host or "xn--" in host:
        return False
    try:
        ipaddress.ip_address(host)
        return False
    except ValueError:
        pass
    return not any(host == s or host.endswith("." + s) for s in _SHORTENERS)


def _same_site(shown: str, real: str) -> bool:
    return shown == real or real.endswith("." + shown) or shown.endswith("." + real)


class _EmailScan(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags, self.urls, self.anchors = set(), [], []
        self._href, self._text = None, []

    def handle_starttag(self, tag, attrs):
        self.tags.add(tag.lower())
        self.urls += [v for k, v in attrs if k.lower() in ("href", "src") and v]
        if tag.lower() == "a":
            self._href = dict((k.lower(), v) for k, v in attrs).get("href")
            self._text = []

    def handle_data(self, data):
        if self._href is not None:
            self._text.append(data)

    def handle_endtag(self, tag):
        if tag.lower() == "a" and self._href is not None:
            self.anchors.append((self._href, "".join(self._text)))
            self._href, self._text = None, []


def _assert_safe_email(subject: str, html: str) -> None:
    scan = _EmailScan()
    scan.feed(html)
    if scan.tags & {"form", "input", "textarea", "select"}:
        raise ValueError("No forms or input fields in email (G2)")
    body = f"{subject}\n{html}".lower()
    for p in _CRED_ASK:
        if p in body:
            raise ValueError(f"Email asks the recipient for credentials: {p!r} (G2)")
    for url in scan.urls:
        low = url.strip().lower()
        if low.startswith(("mailto:", "tel:", "cid:", "#")):
            continue
        if not low.startswith("https://"):
            raise ValueError(f"Email links/assets must be absolute https: {url!r} (G3)")
        host = urlparse(low).hostname or ""
        if not _host_ok(host) or urlparse(low).username is not None:
            raise ValueError(f"Shortened, numeric-host or credential-bearing URL: {url!r} (G3)")
    for href, text in scan.anchors:
        real = urlparse(href.strip().lower()).hostname or ""
        if not real:
            continue
        for m in _HOSTISH.finditer(text):
            if not _same_site(m.group(1).lower(), real):
                raise ValueError(f"Anchor text {m.group(1)!r} ≠ real link host {real!r} (G3)")


async def send_email(*, to: str, subject: str, html: str) -> str | None:
    _assert_safe_email(subject, html)
    payload = {"to": [to], "subject": subject, "html": html, "from_name": EMAIL_FROM_NAME}
    if EMAIL_REPLY_TO:
        payload["contact_email"] = EMAIL_REPLY_TO
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            f"{EMAIL_BASE_URL}/api/v1/email/send",
            headers={"X-Email-Key": EMAIL_KEY},
            json=payload,
        )
    resp.raise_for_status()
    return resp.json().get("id")


def _wrap(title: str, body: str) -> str:
    return (
        '<table role="presentation" width="100%" style="background:#090d16;padding:32px 0">'
        '<tr><td align="center">'
        '<table role="presentation" width="560" style="background:#111827;border:1px solid #334155;'
        'border-radius:12px;padding:32px;font-family:Arial,sans-serif;color:#f8fafc">'
        f'<tr><td><p style="margin:0;font-size:11px;letter-spacing:3px;color:#f59e0b">{escape(EMAIL_FROM_NAME).upper()}</p>'
        f'<h1 style="margin:8px 0 16px;font-size:24px;color:#f8fafc">{title}</h1>{body}'
        f'<p style="margin-top:28px;font-size:12px;color:#94a3b8">Inviato da {escape(EMAIL_FROM_NAME)}. '
        'Non chiediamo mai password o dati di carta via email.</p></td></tr></table></td></tr></table>'
    )


def _fmt_dt(iso: str) -> str:
    from datetime import datetime
    try:
        d = datetime.fromisoformat(iso.replace("Z", "+00:00"))
        return d.strftime("%d/%m/%Y alle %H:%M")
    except Exception:
        return iso


def booking_received_html(booking: dict, pay_url: str, price: float) -> str:
    body = (
        f'<p style="font-size:15px;line-height:1.6">Ciao {escape(booking["name"])}, abbiamo ricevuto la tua richiesta '
        f'di consulenza su <strong>{escape(booking["topic"])}</strong> per il '
        f'<strong>{escape(_fmt_dt(booking["scheduled_at"]))}</strong>.</p>'
        f'<p style="font-size:15px;line-height:1.6">Per confermare l\'appuntamento completa il pagamento di '
        f'<strong>€{price:.2f}</strong> tramite il pulsante qui sotto (pagamento sicuro gestito da Stripe).</p>'
        f'<p style="margin:24px 0"><a href="{escape(pay_url)}" style="background:#f59e0b;color:#0b1220;'
        f'padding:14px 24px;border-radius:8px;font-weight:bold;text-decoration:none;display:inline-block">'
        f'Completa il pagamento</a></p>'
        f'<p style="font-size:13px;color:#cbd5e1">Se hai già pagato, ignora questo messaggio: riceverai a breve la conferma.</p>'
    )
    return _wrap("Richiesta ricevuta", body)


def booking_paid_html(booking: dict, price: float) -> str:
    body = (
        f'<p style="font-size:15px;line-height:1.6">Ciao {escape(booking["name"])}, il pagamento di '
        f'<strong>€{price:.2f}</strong> è andato a buon fine e la tua consulenza è <strong>confermata</strong>.</p>'
        '<table role="presentation" style="margin:16px 0;font-size:14px;color:#e2e8f0">'
        f'<tr><td style="padding:4px 12px 4px 0;color:#94a3b8">Argomento</td><td>{escape(booking["topic"])}</td></tr>'
        f'<tr><td style="padding:4px 12px 4px 0;color:#94a3b8">Data e ora</td><td>{escape(_fmt_dt(booking["scheduled_at"]))}</td></tr>'
        '</table>'
        '<p style="font-size:15px;line-height:1.6">Ti contatteremo all\'indirizzo email o al telefono indicato con i dettagli per il collegamento. A presto!</p>'
    )
    return _wrap("Consulenza confermata", body)
