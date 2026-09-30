import os
from typing import Any
import httpx
from fastapi import HTTPException

AYRSHARE_BASE = "https://api.ayrshare.com/api"
PLATFORMS = ["instagram", "facebook", "tiktok", "youtube", "linkedin", "twitter"]


def api_key() -> str:
    return (os.environ.get("AYRSHARE_API_KEY") or "").strip()


def configured() -> bool:
    return bool(api_key())


async def request(method: str, path: str, **kwargs) -> dict[str, Any]:
    if not configured():
        raise HTTPException(503, "Ayrshare non configurato: aggiungi AYRSHARE_API_KEY nelle impostazioni del backend.")
    headers = {"Authorization": f"Bearer {api_key()}", "Content-Type": "application/json"}
    try:
        async with httpx.AsyncClient(base_url=AYRSHARE_BASE, timeout=60.0) as c:
            r = await c.request(method, path, headers=headers, **kwargs)
    except httpx.HTTPError as e:
        raise HTTPException(502, f"Ayrshare non raggiungibile: {e.__class__.__name__}")
    try:
        data = r.json()
    except ValueError:
        data = {"raw": r.text}
    if r.is_error:
        msg = data.get("message") or (data.get("errors") or [{}])[0].get("message") if isinstance(data, dict) else None
        raise HTTPException(r.status_code, msg or "Errore Ayrshare")
    return data


def build_post_payload(reel: dict, media_url: str, schedule_iso: str | None) -> dict:
    platforms = [p for p in reel.get("platforms", []) if p in PLATFORMS]
    payload: dict[str, Any] = {
        "post": reel.get("caption") or reel.get("title") or "",
        "platforms": platforms,
        "mediaUrls": [media_url],
        "isVideo": True,
        "validateScheduled": True,
        "id": reel["id"],
    }
    if schedule_iso:
        payload["scheduleDate"] = schedule_iso
    if "facebook" in platforms:
        payload["faceBookOptions"] = {"reels": True}
    if "instagram" in platforms:
        payload["instagramOptions"] = {"shareReelsFeed": True}
    if "youtube" in platforms:
        payload["youTubeOptions"] = {"title": (reel.get("title") or "Reel")[:100], "shorts": True, "visibility": "public"}
    if "tiktok" in platforms:
        payload["tikTokOptions"] = {"privacyLevel": "PUBLIC_TO_EVERYONE"}
    return payload


def map_status(result: dict) -> str:
    st = (result or {}).get("status")
    if st == "success":
        return "pubblicato"
    if st == "scheduled":
        return "in_coda"
    if st == "error":
        return "fallito"
    return "in_elaborazione"
