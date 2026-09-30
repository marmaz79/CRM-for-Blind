from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import asyncio
import hmac
import shutil
import logging
import uuid
import bcrypt
import jwt
import httpx
import stripe
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, status, UploadFile, File, Form, BackgroundTasks
from starlette.middleware.cors import CORSMiddleware
import emailer
import storage
import social
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict

EMERGENT_SESSION_URL = "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data"
SESSION_DAYS = 7

# --- Config ---
JWT_ALGORITHM = "HS256"
JWT_ACCESS_MINUTES = 60 * 24  # 1 day
JWT_REFRESH_DAYS = 30

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="Nexus CRM API")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("crm")

stripe.api_key = os.environ.get("STRIPE_SECRET_KEY") or "sk_test_emergent"
STRIPE_WEBHOOK_SECRET = os.environ.get("STRIPE_WEBHOOK_SECRET", "")
SAAS_TAX_CODE = "txcd_10103001"
CONSULTATION_PRICE = float(os.environ.get("CONSULTATION_PRICE_EUR") or 99)
FRONTEND_URL = (os.environ.get("FRONTEND_URL") or "").strip().strip('"').rstrip("/")
UPLOAD_DIR = ROOT_DIR / "tmp_uploads"
REEL_STATUSES = ("bozza", "in_coda", "in_elaborazione", "pubblicato", "fallito")


# --- Helpers ---
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False


def jwt_secret() -> str:
    return os.environ["JWT_SECRET"]


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=JWT_ACCESS_MINUTES),
        "type": "access",
    }
    return jwt.encode(payload, jwt_secret(), algorithm=JWT_ALGORITHM)


def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_REFRESH_DAYS),
        "type": "refresh",
    }
    return jwt.encode(payload, jwt_secret(), algorithm=JWT_ALGORITHM)


def set_auth_cookies(response: Response, access: str, refresh: str) -> None:
    response.set_cookie("access_token", access, httponly=True, secure=True,
                        samesite="none", max_age=JWT_ACCESS_MINUTES * 60, path="/")
    response.set_cookie("refresh_token", refresh, httponly=True, secure=True,
                        samesite="none", max_age=JWT_REFRESH_DAYS * 24 * 3600, path="/")


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def clean_user(user: dict) -> dict:
    return {
        "id": user["id"],
        "email": user["email"],
        "name": user.get("name", ""),
        "role": user.get("role", "user"),
        "picture": user.get("picture", ""),
        "created_at": user.get("created_at"),
    }


async def _user_from_session_token(session_token: str) -> Optional[dict]:
    sess = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
    if not sess:
        return None
    exp = sess.get("expires_at")
    if isinstance(exp, str):
        exp = datetime.fromisoformat(exp)
    if exp and exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp and exp < datetime.now(timezone.utc):
        return None
    return await db.users.find_one({"id": sess["user_id"]}, {"_id": 0, "password_hash": 0})


async def get_current_user(request: Request) -> dict:
    # 1) Google/Emergent session cookie
    session_token = request.cookies.get("session_token")
    if session_token:
        user = await _user_from_session_token(session_token)
        if user:
            return user

    # 2) JWT access token (email/password)
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Non autenticato")
    try:
        payload = jwt.decode(token, jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Tipo di token non valido")
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="Utente non trovato")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token scaduto")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token non valido")


# --- Models ---
class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = Field(min_length=1, max_length=100)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class CustomerIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str
    email: Optional[str] = ""
    phone: Optional[str] = ""
    company: Optional[str] = ""
    address: Optional[str] = ""
    tags: List[str] = []
    notes: Optional[str] = ""


class LeadIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: str
    customer_id: Optional[str] = None
    customer_name: Optional[str] = ""
    email: Optional[str] = ""
    phone: Optional[str] = ""
    value: float = 0
    stage: str = "nuovo"  # nuovo | qualificato | in_trattativa | vinto | perso
    source: Optional[str] = ""
    notes: Optional[str] = ""


class LeadStageIn(BaseModel):
    stage: Literal["nuovo", "qualificato", "in_trattativa", "vinto", "perso"]


class FunnelStep(BaseModel):
    model_config = ConfigDict(extra="allow")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    type: str = "page"  # optin | sales | order | upsell | downsell | thankyou | webinar | email | call | custom
    description: str = ""
    url: str = ""
    visits: int = 0
    conversions: int = 0
    sections: List[dict] = []


class FunnelIn(BaseModel):
    name: str
    description: Optional[str] = ""
    steps: List[FunnelStep] = []


class NoteIn(BaseModel):
    customer_id: Optional[str] = None
    lead_id: Optional[str] = None
    kind: str = "note"  # note | call | email | task
    content: str
    due_at: Optional[str] = None


class PaymentIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    customer_id: Optional[str] = None
    customer_name: Optional[str] = ""
    lead_id: Optional[str] = None
    description: str
    amount: float
    currency: str = "EUR"
    status: Literal["pending", "paid", "failed", "refunded"] = "pending"
    method: Optional[str] = ""
    due_at: Optional[str] = None
    paid_at: Optional[str] = None


class PlanCheckoutIn(BaseModel):
    lookup_key: str
    origin_url: str


class OriginIn(BaseModel):
    origin_url: str


class BookingIn(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = ""
    topic: str
    scheduled_at: str
    message: Optional[str] = ""
    origin_url: Optional[str] = None


class ReelUpdate(BaseModel):
    title: Optional[str] = None
    caption: Optional[str] = Field(default=None, max_length=2200)
    platforms: Optional[List[str]] = None
    scheduled_at: Optional[str] = None


class UploadInit(BaseModel):
    filename: str
    size: int = Field(gt=0, le=300 * 1024 * 1024)


class UploadComplete(BaseModel):
    upload_id: str
    filename: str
    total_chunks: int = Field(ge=1)


class BookingStatusIn(BaseModel):
    status: Literal["pending", "confirmed", "declined", "completed"]


# --- Auth routes ---
@api.post("/auth/register")
async def register(payload: UserRegister, response: Response):
    email = payload.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email già registrata")
    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id,
        "email": email,
        "name": payload.name,
        "password_hash": hash_password(payload.password),
        "role": "user",
        "created_at": now_iso(),
    }
    await db.users.insert_one(doc)
    access = create_access_token(user_id, email)
    refresh = create_refresh_token(user_id)
    set_auth_cookies(response, access, refresh)
    return {"user": clean_user(doc), "access_token": access}


@api.post("/auth/login")
async def login(payload: UserLogin, response: Response):
    email = payload.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Credenziali non valide")
    access = create_access_token(user["id"], email)
    refresh = create_refresh_token(user["id"])
    set_auth_cookies(response, access, refresh)
    return {"user": clean_user(user), "access_token": access}


class GoogleSessionIn(BaseModel):
    session_id: str


@api.post("/auth/google/session")
async def google_session(payload: GoogleSessionIn, response: Response):
    """Exchange Emergent session_id for our session cookie. Creates/links user by email."""
    try:
        async with httpx.AsyncClient(timeout=10) as http:
            r = await http.get(EMERGENT_SESSION_URL, headers={"X-Session-ID": payload.session_id})
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="Sessione Google non valida")
        data = r.json()
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("google session exchange failed")
        raise HTTPException(status_code=502, detail="Errore contatto Emergent Auth")

    email = (data.get("email") or "").lower().strip()
    name = data.get("name") or email
    picture = data.get("picture") or ""
    session_token = data.get("session_token")
    if not email or not session_token:
        raise HTTPException(status_code=502, detail="Risposta Google incompleta")

    user = await db.users.find_one({"email": email})
    if not user:
        user_id = str(uuid.uuid4())
        role = "admin" if email == os.environ.get("ADMIN_EMAIL", "").lower() else "user"
        user_doc = {
            "id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "role": role,
            "auth_provider": "google",
            "created_at": now_iso(),
        }
        await db.users.insert_one(user_doc)
        user = user_doc
    else:
        await db.users.update_one({"email": email}, {"$set": {"name": name, "picture": picture}})
        user = await db.users.find_one({"email": email}, {"_id": 0, "password_hash": 0})

    expires_at = datetime.now(timezone.utc) + timedelta(days=SESSION_DAYS)
    await db.user_sessions.insert_one({
        "session_token": session_token,
        "user_id": user["id"],
        "email": email,
        "expires_at": expires_at,
        "created_at": datetime.now(timezone.utc),
    })

    response.set_cookie(
        "session_token", session_token, httponly=True, secure=True,
        samesite="none", max_age=SESSION_DAYS * 24 * 3600, path="/",
    )
    return {"user": clean_user(user)}


@api.post("/auth/logout")
async def logout(request: Request, response: Response):
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    response.delete_cookie("session_token", path="/")
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"ok": True}


@api.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return clean_user(user)


# --- Customers ---
@api.get("/customers")
async def list_customers(user=Depends(get_current_user), q: str = ""):
    query = {"owner_id": user["id"]}
    if q:
        query["$or"] = [
            {"name": {"$regex": q, "$options": "i"}},
            {"email": {"$regex": q, "$options": "i"}},
            {"company": {"$regex": q, "$options": "i"}},
        ]
    items = await db.customers.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return items


@api.post("/customers")
async def create_customer(payload: CustomerIn, user=Depends(get_current_user)):
    doc = payload.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["owner_id"] = user["id"]
    doc["created_at"] = now_iso()
    doc["updated_at"] = now_iso()
    await db.customers.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.get("/customers/{cid}")
async def get_customer(cid: str, user=Depends(get_current_user)):
    doc = await db.customers.find_one({"id": cid, "owner_id": user["id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Cliente non trovato")
    return doc


@api.patch("/customers/{cid}")
async def update_customer(cid: str, payload: CustomerIn, user=Depends(get_current_user)):
    updates = payload.model_dump()
    updates["updated_at"] = now_iso()
    res = await db.customers.update_one({"id": cid, "owner_id": user["id"]}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(404, "Cliente non trovato")
    doc = await db.customers.find_one({"id": cid}, {"_id": 0})
    return doc


@api.delete("/customers/{cid}")
async def delete_customer(cid: str, user=Depends(get_current_user)):
    res = await db.customers.delete_one({"id": cid, "owner_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Cliente non trovato")
    await db.notes.delete_many({"customer_id": cid, "owner_id": user["id"]})
    return {"ok": True}


# --- Leads ---
@api.get("/leads")
async def list_leads(user=Depends(get_current_user)):
    items = await db.leads.find({"owner_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(2000)
    return items


@api.post("/leads")
async def create_lead(payload: LeadIn, user=Depends(get_current_user)):
    doc = payload.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["owner_id"] = user["id"]
    doc["created_at"] = now_iso()
    doc["updated_at"] = now_iso()
    await db.leads.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.patch("/leads/{lid}")
async def update_lead(lid: str, payload: LeadIn, user=Depends(get_current_user)):
    updates = payload.model_dump()
    updates["updated_at"] = now_iso()
    res = await db.leads.update_one({"id": lid, "owner_id": user["id"]}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(404, "Lead non trovato")
    doc = await db.leads.find_one({"id": lid}, {"_id": 0})
    return doc


@api.patch("/leads/{lid}/stage")
async def move_lead_stage(lid: str, payload: LeadStageIn, user=Depends(get_current_user)):
    res = await db.leads.update_one(
        {"id": lid, "owner_id": user["id"]},
        {"$set": {"stage": payload.stage, "updated_at": now_iso()}}
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Lead non trovato")
    doc = await db.leads.find_one({"id": lid}, {"_id": 0})
    return doc


@api.delete("/leads/{lid}")
async def delete_lead(lid: str, user=Depends(get_current_user)):
    res = await db.leads.delete_one({"id": lid, "owner_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Lead non trovato")
    return {"ok": True}


# --- Funnels ---
@api.get("/funnels")
async def list_funnels(user=Depends(get_current_user)):
    items = await db.funnels.find({"owner_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return items


@api.post("/funnels")
async def create_funnel(payload: FunnelIn, user=Depends(get_current_user)):
    doc = payload.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["owner_id"] = user["id"]
    doc["created_at"] = now_iso()
    doc["updated_at"] = now_iso()
    await db.funnels.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.get("/funnels/{fid}")
async def get_funnel(fid: str, user=Depends(get_current_user)):
    doc = await db.funnels.find_one({"id": fid, "owner_id": user["id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Funnel non trovato")
    return doc


@api.patch("/funnels/{fid}")
async def update_funnel(fid: str, payload: FunnelIn, user=Depends(get_current_user)):
    updates = payload.model_dump()
    updates["updated_at"] = now_iso()
    res = await db.funnels.update_one({"id": fid, "owner_id": user["id"]}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(404, "Funnel non trovato")
    doc = await db.funnels.find_one({"id": fid}, {"_id": 0})
    return doc


@api.delete("/funnels/{fid}")
async def delete_funnel(fid: str, user=Depends(get_current_user)):
    res = await db.funnels.delete_one({"id": fid, "owner_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Funnel non trovato")
    return {"ok": True}


# --- Notes / Activities ---
@api.get("/notes")
async def list_notes(user=Depends(get_current_user), customer_id: Optional[str] = None,
                     lead_id: Optional[str] = None):
    query = {"owner_id": user["id"]}
    if customer_id:
        query["customer_id"] = customer_id
    if lead_id:
        query["lead_id"] = lead_id
    items = await db.notes.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items


@api.post("/notes")
async def create_note(payload: NoteIn, user=Depends(get_current_user)):
    doc = payload.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["owner_id"] = user["id"]
    doc["created_at"] = now_iso()
    await db.notes.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.delete("/notes/{nid}")
async def delete_note(nid: str, user=Depends(get_current_user)):
    res = await db.notes.delete_one({"id": nid, "owner_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Nota non trovata")
    return {"ok": True}


# --- Payments ---
@api.get("/payments")
async def list_payments(user=Depends(get_current_user)):
    items = await db.payments.find({"owner_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return items


@api.post("/payments")
async def create_payment(payload: PaymentIn, user=Depends(get_current_user)):
    doc = payload.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["owner_id"] = user["id"]
    doc["created_at"] = now_iso()
    doc["updated_at"] = now_iso()
    if doc["status"] == "paid" and not doc.get("paid_at"):
        doc["paid_at"] = now_iso()
    await db.payments.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.patch("/payments/{pid}")
async def update_payment(pid: str, payload: PaymentIn, user=Depends(get_current_user)):
    updates = payload.model_dump()
    updates["updated_at"] = now_iso()
    if updates["status"] == "paid" and not updates.get("paid_at"):
        updates["paid_at"] = now_iso()
    if updates["status"] != "paid":
        updates["paid_at"] = None
    res = await db.payments.update_one({"id": pid, "owner_id": user["id"]}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(404, "Pagamento non trovato")
    doc = await db.payments.find_one({"id": pid}, {"_id": 0})
    return doc


@api.delete("/payments/{pid}")
async def delete_payment(pid: str, user=Depends(get_current_user)):
    res = await db.payments.delete_one({"id": pid, "owner_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Pagamento non trovato")
    return {"ok": True}


# --- Stripe Checkout ---
def _stripe_urls(origin: str):
    return (f"{origin}/payment/success?session_id={{CHECKOUT_SESSION_ID}}", f"{origin}/payment/cancel")


def _create_session(**kwargs):
    # tax_mode "full": Stripe Managed Payments, fallback to Stripe Tax if ineligible
    try:
        return stripe.checkout.Session.create(**kwargs, managed_payments={"enabled": True})
    except stripe.InvalidRequestError as e:
        msg = (e.user_message or "").lower()
        if "managed payments" in msg or "ineligible" in msg:
            return stripe.checkout.Session.create(
                **kwargs, automatic_tax={"enabled": True}, billing_address_collection="required",
            )
        raise


async def _record_tx(session, amount: int, currency: str, user_id: Optional[str], payment_id: Optional[str], lookup_key: Optional[str], booking_id: Optional[str] = None):
    await db.payment_transactions.insert_one({
        "session_id": session.id, "user_id": user_id, "payment_id": payment_id, "lookup_key": lookup_key,
        "booking_id": booking_id,
        "amount": amount, "currency": currency, "status": "initiated", "payment_status": "pending",
        "created_at": now_iso(), "updated_at": now_iso(),
    })


async def _send_booking_email(booking: dict, kind: str):
    try:
        if kind == "received":
            pay_url = f"{FRONTEND_URL}/prenota/paga/{booking['id']}"
            html = emailer.booking_received_html(booking, pay_url, CONSULTATION_PRICE)
            subject = f"Richiesta consulenza ricevuta — {emailer.EMAIL_FROM_NAME}"
        else:
            html = emailer.booking_paid_html(booking, CONSULTATION_PRICE)
            subject = f"Consulenza confermata — {emailer.EMAIL_FROM_NAME}"
        email_id = await emailer.send_email(to=booking["email"], subject=subject, html=html)
        await db.bookings.update_one({"id": booking["id"]}, {"$push": {"emails_sent": {"kind": kind, "id": email_id, "at": now_iso()}}})
    except Exception as e:
        logger.error(f"Booking email ({kind}) failed for {booking.get('id')}: {e}")


async def _booking_checkout(booking: dict, origin: str) -> str:
    admin = await db.users.find_one({"email": os.environ.get("ADMIN_EMAIL", "").lower()}, {"_id": 0, "id": 1})
    payment_id = None
    if admin:
        payment_id = str(uuid.uuid4())
        await db.payments.insert_one({
            "id": payment_id, "owner_id": admin["id"], "customer_name": booking["name"],
            "description": f"Consulenza — {booking['topic']}", "amount": CONSULTATION_PRICE, "currency": "EUR",
            "status": "pending", "method": "Stripe", "booking_id": booking["id"], "due_at": booking["scheduled_at"],
            "created_at": now_iso(), "updated_at": now_iso(),
        })
    amount = int(round(CONSULTATION_PRICE * 100))
    session = _create_session(
        line_items=[{"price_data": {"currency": "eur", "unit_amount": amount,
                                    "product_data": {"name": f"Consulenza — {booking['topic']}", "tax_code": SAAS_TAX_CODE}},
                     "quantity": 1}],
        mode="payment",
        customer_email=booking["email"],
        success_url=f"{origin}/payment/success?session_id={{CHECKOUT_SESSION_ID}}&kind=booking",
        cancel_url=f"{origin}/payment/cancel?kind=booking",
        metadata={"booking_id": booking["id"], "payment_id": payment_id or ""},
    )
    await _record_tx(session, amount, "eur", None, payment_id, None, booking_id=booking["id"])
    await db.bookings.update_one({"id": booking["id"]}, {"$set": {"stripe_session_id": session.id, "checkout_url": session.url}})
    return session.url


async def _mark_tx_paid(session_id: str, payment_status: str, subscription=None, payment_intent=None):
    res = await db.payment_transactions.update_one(
        {"session_id": session_id, "payment_status": {"$ne": "paid"}},
        {"$set": {"status": "completed", "payment_status": payment_status,
                  "stripe_subscription_id": subscription, "stripe_payment_intent_id": payment_intent,
                  "updated_at": now_iso()}},
    )
    if res.modified_count and payment_status == "paid":
        tx = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
        if tx and tx.get("payment_id"):
            await db.payments.update_one(
                {"id": tx["payment_id"]},
                {"$set": {"status": "paid", "paid_at": now_iso(), "method": "Stripe", "updated_at": now_iso()}},
            )
        if tx and tx.get("booking_id"):
            await db.bookings.update_one(
                {"id": tx["booking_id"]},
                {"$set": {"payment_status": "paid", "paid_at": now_iso(), "status": "confirmed"}},
            )
            booking = await db.bookings.find_one({"id": tx["booking_id"]}, {"_id": 0})
            if booking:
                await _send_booking_email(booking, "paid")


async def _set_tx_status(query: dict, status_: str):
    await db.payment_transactions.update_one(
        query, {"$set": {"status": status_, "payment_status": status_, "updated_at": now_iso()}}
    )
    tx = await db.payment_transactions.find_one(query, {"_id": 0})
    if tx and tx.get("payment_id") and status_ in ("failed", "refunded"):
        await db.payments.update_one({"id": tx["payment_id"]}, {"$set": {"status": status_, "updated_at": now_iso()}})


@api.post("/payments/checkout")
async def create_plan_checkout(payload: PlanCheckoutIn, request: Request):
    user_id = None
    try:
        user_id = (await get_current_user(request))["id"]
    except HTTPException:
        pass
    prices = stripe.Price.list(lookup_keys=[payload.lookup_key], active=True, limit=1).data
    if not prices:
        raise HTTPException(404, "Piano non trovato")
    price = prices[0]
    success_url, cancel_url = _stripe_urls(payload.origin_url)
    session = _create_session(
        line_items=[{"price": price.id, "quantity": 1}],
        mode="subscription" if price.recurring else "payment",
        success_url=success_url, cancel_url=cancel_url,
        metadata={"user_id": user_id or "", "lookup_key": payload.lookup_key},
    )
    await _record_tx(session, price.unit_amount or 0, price.currency, user_id, None, payload.lookup_key)
    return {"checkout_url": session.url, "session_id": session.id}


@api.post("/payments/{pid}/checkout")
async def create_payment_checkout(pid: str, payload: OriginIn, user=Depends(get_current_user)):
    p = await db.payments.find_one({"id": pid, "owner_id": user["id"]}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Pagamento non trovato")
    if p.get("status") == "paid":
        raise HTTPException(400, "Pagamento già incassato")
    amount = int(round(float(p.get("amount") or 0) * 100))
    if amount < 50:
        raise HTTPException(400, "Importo minimo 0,50 €")
    currency = (p.get("currency") or "EUR").lower()
    success_url, cancel_url = _stripe_urls(payload.origin_url)
    session = _create_session(
        line_items=[{
            "price_data": {
                "currency": currency, "unit_amount": amount,
                "product_data": {"name": p["description"], "tax_code": SAAS_TAX_CODE},
            },
            "quantity": 1,
        }],
        mode="payment",
        success_url=success_url, cancel_url=cancel_url,
        metadata={"user_id": user["id"], "payment_id": pid},
    )
    await _record_tx(session, amount, currency, user["id"], pid, None)
    await db.payments.update_one(
        {"id": pid},
        {"$set": {"stripe_session_id": session.id, "checkout_url": session.url, "method": "Stripe", "updated_at": now_iso()}},
    )
    return {"checkout_url": session.url, "session_id": session.id}


@api.get("/payments/status/{session_id}")
async def payment_status(session_id: str):
    record = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if not record:
        raise HTTPException(404, "Transazione non trovata")
    if record.get("payment_status") != "paid":
        try:
            s = stripe.checkout.Session.retrieve(session_id)
            if s.payment_status == "paid" or s.status == "complete":
                await _mark_tx_paid(session_id, "paid", s.subscription, s.payment_intent)
                record = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
        except stripe.StripeError:
            pass
    return {"session_id": record["session_id"], "status": record["status"], "payment_status": record["payment_status"]}


@api.post("/stripe/webhook")
async def stripe_webhook(request: Request):
    payload = await request.body()
    sig = request.headers.get("stripe-signature", "")
    try:
        event = stripe.Webhook.construct_event(payload, sig, STRIPE_WEBHOOK_SECRET)
    except stripe.SignatureVerificationError:
        raise HTTPException(400, "Firma non valida")
    obj, t = event["data"]["object"], event["type"]
    if t == "checkout.session.completed":
        await _mark_tx_paid(obj["id"], obj.get("payment_status", "paid"), obj.get("subscription"), obj.get("payment_intent"))
    elif t == "checkout.session.async_payment_succeeded":
        await _mark_tx_paid(obj["id"], "paid", obj.get("subscription"), obj.get("payment_intent"))
    elif t == "checkout.session.async_payment_failed":
        await _set_tx_status({"session_id": obj["id"]}, "failed")
    elif t == "checkout.session.expired":
        await _set_tx_status({"session_id": obj["id"]}, "expired")
    elif t == "charge.refunded":
        await _set_tx_status({"stripe_payment_intent_id": obj.get("payment_intent")}, "refunded")
    return {"status": "ok"}


# --- Bookings (public + admin) ---
@api.post("/bookings")
async def create_booking_public(payload: BookingIn, background: BackgroundTasks):
    """Public endpoint - saves the request, opens Stripe checkout and emails the visitor."""
    doc = payload.model_dump()
    origin = (doc.pop("origin_url") or FRONTEND_URL).rstrip("/")
    doc["id"] = str(uuid.uuid4())
    doc["status"] = "pending"
    doc["payment_status"] = "pending"
    doc["price"] = CONSULTATION_PRICE
    doc["created_at"] = now_iso()
    await db.bookings.insert_one(doc)
    doc.pop("_id", None)
    checkout_url = await _booking_checkout(doc, origin)
    background.add_task(_send_booking_email, doc, "received")
    return {**doc, "checkout_url": checkout_url}


@api.get("/bookings/{bid}/pay")
async def booking_pay_link(bid: str, origin_url: Optional[str] = None):
    """Public: returns a live Stripe checkout URL for an unpaid booking (used by the email link)."""
    booking = await db.bookings.find_one({"id": bid}, {"_id": 0})
    if not booking:
        raise HTTPException(404, "Prenotazione non trovata")
    if booking.get("payment_status") == "paid":
        return {"paid": True, "checkout_url": None}
    sid = booking.get("stripe_session_id")
    if sid:
        try:
            s = stripe.checkout.Session.retrieve(sid)
            if s.status == "open":
                return {"paid": False, "checkout_url": s.url}
        except stripe.StripeError:
            pass
    url = await _booking_checkout(booking, (origin_url or FRONTEND_URL).rstrip("/"))
    return {"paid": False, "checkout_url": url}


@api.get("/bookings")
async def list_bookings(user=Depends(get_current_user)):
    items = await db.bookings.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items


@api.patch("/bookings/{bid}")
async def update_booking(bid: str, payload: BookingStatusIn, user=Depends(get_current_user)):
    res = await db.bookings.update_one({"id": bid}, {"$set": {"status": payload.status}})
    if res.matched_count == 0:
        raise HTTPException(404, "Prenotazione non trovata")
    doc = await db.bookings.find_one({"id": bid}, {"_id": 0})
    return doc


@api.delete("/bookings/{bid}")
async def delete_booking(bid: str, user=Depends(get_current_user)):
    res = await db.bookings.delete_one({"id": bid})
    if res.deleted_count == 0:
        raise HTTPException(404, "Prenotazione non trovata")
    return {"ok": True}


# --- Reels & Social ---
VIDEO_TYPES = {"mp4": "video/mp4", "mov": "video/quicktime", "webm": "video/webm", "m4v": "video/x-m4v"}


def _ext(filename: str) -> str:
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in VIDEO_TYPES:
        raise HTTPException(400, "Formato non supportato. Usa MP4, MOV, WEBM o M4V.")
    return ext


def _media_url(reel: dict) -> str:
    return f"{FRONTEND_URL}/api/media/{reel['id']}.{reel['ext']}"


def _public_reel(reel: dict) -> dict:
    reel = {k: v for k, v in reel.items() if k not in ("_id", "storage_path")}
    reel["media_url"] = _media_url(reel)
    return reel


@api.post("/reels/upload/init")
async def reel_upload_init(payload: UploadInit, user=Depends(get_current_user)):
    _ext(payload.filename)
    upload_id = str(uuid.uuid4())
    (UPLOAD_DIR / upload_id).mkdir(parents=True, exist_ok=True)
    await db.reel_uploads.insert_one({"upload_id": upload_id, "owner_id": user["id"], "filename": payload.filename,
                                      "size": payload.size, "created_at": now_iso()})
    return {"upload_id": upload_id}


@api.post("/reels/upload/chunk")
async def reel_upload_chunk(upload_id: str = Form(...), index: int = Form(...), chunk: UploadFile = File(...), user=Depends(get_current_user)):
    up = await db.reel_uploads.find_one({"upload_id": upload_id, "owner_id": user["id"]})
    if not up:
        raise HTTPException(404, "Upload non trovato")
    data = await chunk.read()
    if len(data) > 8 * 1024 * 1024:
        raise HTTPException(413, "Chunk troppo grande (max 8 MB)")
    (UPLOAD_DIR / upload_id / f"{index:06d}.part").write_bytes(data)
    return {"ok": True, "index": index, "size": len(data)}


@api.post("/reels/upload/complete")
async def reel_upload_complete(payload: UploadComplete, user=Depends(get_current_user)):
    up = await db.reel_uploads.find_one({"upload_id": payload.upload_id, "owner_id": user["id"]})
    if not up:
        raise HTTPException(404, "Upload non trovato")
    folder = UPLOAD_DIR / payload.upload_id
    parts = sorted(folder.glob("*.part"))
    if len(parts) != payload.total_chunks:
        raise HTTPException(400, f"Chunk mancanti: ricevuti {len(parts)} su {payload.total_chunks}")
    data = b"".join(p.read_bytes() for p in parts)
    shutil.rmtree(folder, ignore_errors=True)
    ext = _ext(payload.filename)
    reel_id = str(uuid.uuid4())
    path = f"{storage.APP_NAME}/reels/{user['id']}/{reel_id}.{ext}"
    try:
        result = await asyncio.to_thread(storage.put_object, path, data, VIDEO_TYPES[ext])
    except Exception as e:
        logger.error(f"Storage upload failed: {e}")
        raise HTTPException(502, "Caricamento sullo storage non riuscito. Riprova.")
    reel = {
        "id": reel_id, "owner_id": user["id"], "title": payload.filename.rsplit(".", 1)[0][:80], "caption": "",
        "platforms": [], "status": "bozza", "scheduled_at": None, "published_at": None,
        "ayrshare_id": None, "post_ids": [], "error": None,
        "storage_path": result["path"], "original_filename": payload.filename, "content_type": VIDEO_TYPES[ext],
        "ext": ext, "size": result.get("size", len(data)), "is_deleted": False,
        "created_at": now_iso(), "updated_at": now_iso(),
    }
    await db.reels.insert_one(reel)
    await db.reel_uploads.delete_one({"upload_id": payload.upload_id})
    return _public_reel(reel)


@api.get("/media/{reel_id}.{ext}")
async def serve_media(reel_id: str, ext: str, request: Request):
    """Public video URL (unguessable id) used by the player and by Ayrshare."""
    reel = await db.reels.find_one({"id": reel_id, "is_deleted": False})
    if not reel:
        raise HTTPException(404, "Video non trovato")
    try:
        data, _ = await asyncio.to_thread(storage.get_object, reel["storage_path"])
    except Exception as e:
        logger.error(f"Storage read failed: {e}")
        raise HTTPException(502, "Video non disponibile")
    total = len(data)
    headers = {"Accept-Ranges": "bytes", "Cache-Control": "public, max-age=3600"}
    rng = request.headers.get("range")
    if rng and rng.startswith("bytes="):
        start_s, _, end_s = rng[6:].partition("-")
        start = int(start_s or 0)
        end = min(int(end_s) if end_s else total - 1, total - 1)
        if start > end or start >= total:
            raise HTTPException(416, "Range non valido")
        headers["Content-Range"] = f"bytes {start}-{end}/{total}"
        return Response(content=data[start:end + 1], status_code=206, media_type=reel["content_type"], headers=headers)
    return Response(content=data, media_type=reel["content_type"], headers=headers)


@api.get("/reels")
async def list_reels(user=Depends(get_current_user)):
    items = await db.reels.find({"owner_id": user["id"], "is_deleted": False}).sort("created_at", -1).to_list(500)
    return [_public_reel(r) for r in items]


@api.patch("/reels/{rid}")
async def update_reel(rid: str, payload: ReelUpdate, user=Depends(get_current_user)):
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if "platforms" in updates:
        updates["platforms"] = [p for p in updates["platforms"] if p in social.PLATFORMS]
    if "scheduled_at" in updates and updates["scheduled_at"] == "":
        updates["scheduled_at"] = None
    updates["updated_at"] = now_iso()
    res = await db.reels.update_one({"id": rid, "owner_id": user["id"], "is_deleted": False}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(404, "Reel non trovato")
    return _public_reel(await db.reels.find_one({"id": rid}))


@api.delete("/reels/{rid}")
async def delete_reel(rid: str, user=Depends(get_current_user)):
    reel = await db.reels.find_one({"id": rid, "owner_id": user["id"], "is_deleted": False})
    if not reel:
        raise HTTPException(404, "Reel non trovato")
    if reel.get("ayrshare_id") and reel.get("status") == "in_coda" and social.configured():
        try:
            await social.request("DELETE", "/post", json={"id": reel["ayrshare_id"]})
        except HTTPException as e:
            logger.warning(f"Ayrshare delete failed: {e.detail}")
    await db.reels.update_one({"id": rid}, {"$set": {"is_deleted": True, "updated_at": now_iso()}})
    return {"ok": True}


@api.post("/reels/{rid}/publish")
async def publish_reel(rid: str, now: bool = False, user=Depends(get_current_user)):
    reel = await db.reels.find_one({"id": rid, "owner_id": user["id"], "is_deleted": False})
    if not reel:
        raise HTTPException(404, "Reel non trovato")
    if not reel.get("platforms"):
        raise HTTPException(400, "Seleziona almeno un profilo social.")
    if reel.get("status") in ("in_coda", "pubblicato"):
        raise HTTPException(400, "Reel già programmato o pubblicato.")
    schedule_iso = None
    if not now and reel.get("scheduled_at"):
        dt = datetime.fromisoformat(reel["scheduled_at"].replace("Z", "+00:00"))
        if dt <= datetime.now(timezone.utc):
            raise HTTPException(422, "La data di programmazione deve essere nel futuro.")
        schedule_iso = dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    payload = social.build_post_payload(reel, _media_url(reel), schedule_iso)
    try:
        result = await social.request("POST", "/post", json=payload)
    except HTTPException as e:
        if e.status_code in (502, 503):
            raise
        await db.reels.update_one({"id": rid}, {"$set": {"status": "fallito", "error": str(e.detail), "updated_at": now_iso()}})
        raise
    status_ = social.map_status(result)
    updates = {"status": status_, "ayrshare_id": result.get("id"), "post_ids": result.get("postIds", []),
               "error": None, "updated_at": now_iso(), "last_result": result}
    if status_ == "pubblicato":
        updates["published_at"] = now_iso()
    if status_ == "fallito":
        errs = result.get("errors") or []
        updates["error"] = "; ".join(str(e.get("message", e)) for e in errs) or "Errore di pubblicazione"
    if now:
        updates["scheduled_at"] = None
    await db.reels.update_one({"id": rid}, {"$set": updates})
    return _public_reel(await db.reels.find_one({"id": rid}))


@api.get("/social/profiles")
async def social_profiles(user=Depends(get_current_user)):
    if not social.configured():
        return {"configured": False, "accounts": [], "display_names": []}
    try:
        data = await social.request("GET", "/user")
    except HTTPException as e:
        return {"configured": True, "accounts": [], "display_names": [], "error": str(e.detail)}
    return {"configured": True, "accounts": data.get("activeSocialAccounts", []),
            "display_names": data.get("displayNames", []), "title": data.get("title")}


async def _sync_reels():
    if not social.configured():
        return
    cursor = db.reels.find({"is_deleted": False, "ayrshare_id": {"$ne": None}, "status": {"$in": ["in_coda", "in_elaborazione"]}})
    async for reel in cursor:
        try:
            hist = await social.request("GET", f"/history/{reel['ayrshare_id']}")
        except HTTPException:
            continue
        st = hist.get("status")
        updates = {"updated_at": now_iso(), "post_ids": hist.get("postIds", reel.get("post_ids", []))}
        if st == "success":
            updates.update(status="pubblicato", published_at=now_iso(), error=None)
        elif st == "error":
            errs = hist.get("errors") or []
            updates.update(status="fallito", error="; ".join(str(e.get("message", e)) for e in errs) or "Errore di pubblicazione")
        else:
            continue
        await db.reels.update_one({"id": reel["id"]}, {"$set": updates})


@api.post("/reels/sync")
async def reels_sync_now(user=Depends(get_current_user)):
    await _sync_reels()
    return {"ok": True}


@api.post("/cron/reels-sync")
async def cron_reels_sync(request: Request, background: BackgroundTasks):
    # Cron endpoints must ack 2xx immediately; enqueue/background the actual work.
    secret = os.environ.get("WEBHOOK_CRON_SECRET", "")
    auth = request.headers.get("Authorization", "")
    token = auth[7:] if auth.startswith("Bearer ") else ""
    if not secret or not hmac.compare_digest(token, secret):
        raise HTTPException(401, "Non autorizzato")
    run_id = request.headers.get("X-Webhook-Id") or str(uuid.uuid4())
    res = await db.cron_runs.update_one({"run_id": run_id}, {"$setOnInsert": {"run_id": run_id, "at": now_iso()}}, upsert=True)
    if res.upserted_id is not None:
        background.add_task(_sync_reels)
    return {"accepted": True, "run_id": run_id}


# --- Stats ---
@api.get("/stats/dashboard")
async def stats(user=Depends(get_current_user)):
    leads = await db.leads.find({"owner_id": user["id"]}, {"_id": 0}).to_list(5000)
    customers_count = await db.customers.count_documents({"owner_id": user["id"]})
    bookings_pending = await db.bookings.count_documents({"status": "pending"})

    stage_counts = {"nuovo": 0, "qualificato": 0, "in_trattativa": 0, "vinto": 0, "perso": 0}
    total_pipeline_value = 0.0
    won_value = 0.0
    for l in leads:
        s = l.get("stage", "nuovo")
        if s in stage_counts:
            stage_counts[s] += 1
        if s not in ("vinto", "perso"):
            total_pipeline_value += float(l.get("value", 0) or 0)
        if s == "vinto":
            won_value += float(l.get("value", 0) or 0)
    total = len(leads)
    won = stage_counts["vinto"]
    conversion = round((won / total) * 100, 1) if total else 0.0

    # Monthly revenue (won leads) — group by YYYY-MM
    monthly = {}
    for l in leads:
        if l.get("stage") == "vinto":
            ts = l.get("updated_at") or l.get("created_at")
            if ts:
                key = ts[:7]
                monthly[key] = monthly.get(key, 0) + float(l.get("value", 0) or 0)
    monthly_series = [{"month": k, "revenue": round(v, 2)} for k, v in sorted(monthly.items())]

    payments = await db.payments.find({"owner_id": user["id"]}, {"_id": 0}).to_list(2000)
    total_paid = sum(float(p.get("amount", 0) or 0) for p in payments if p.get("status") == "paid")
    total_pending = sum(float(p.get("amount", 0) or 0) for p in payments if p.get("status") == "pending")

    return {
        "total_leads": total,
        "customers_count": customers_count,
        "bookings_pending": bookings_pending,
        "conversion_rate": conversion,
        "pipeline_value": round(total_pipeline_value, 2),
        "won_value": round(won_value, 2),
        "stage_counts": stage_counts,
        "monthly_revenue": monthly_series,
        "total_paid": round(total_paid, 2),
        "total_pending": round(total_pending, 2),
        "payments_count": len(payments),
    }


@api.get("/health")
async def health():
    return {"status": "ok"}


# --- App wiring ---
app.include_router(api)

origins = os.environ.get("CORS_ORIGINS", "").split(",")
origins = [o.strip() for o in origins if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.user_sessions.create_index("session_token", unique=True)
    await db.user_sessions.create_index("expires_at", expireAfterSeconds=0)
    await db.customers.create_index("owner_id")
    await db.leads.create_index("owner_id")
    await db.funnels.create_index("owner_id")
    await db.notes.create_index("owner_id")
    await db.payments.create_index("owner_id")
    await db.payment_transactions.create_index("session_id", unique=True)
    await db.reels.create_index("owner_id")
    await db.cron_runs.create_index("run_id", unique=True)
    UPLOAD_DIR.mkdir(exist_ok=True)
    try:
        await asyncio.to_thread(storage.init_storage)
        logger.info("Storage initialized")
    except Exception as e:
        logger.error(f"Storage init failed: {e}")

    admin_email = os.environ.get("ADMIN_EMAIL", "").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "")
    if admin_email and admin_password:
        existing = await db.users.find_one({"email": admin_email})
        if not existing:
            await db.users.insert_one({
                "id": str(uuid.uuid4()),
                "email": admin_email,
                "name": "Admin",
                "password_hash": hash_password(admin_password),
                "role": "admin",
                "created_at": now_iso(),
            })
            logger.info(f"Admin seeded: {admin_email}")
        elif not verify_password(admin_password, existing["password_hash"]):
            await db.users.update_one(
                {"email": admin_email},
                {"$set": {"password_hash": hash_password(admin_password)}}
            )
            logger.info(f"Admin password updated: {admin_email}")


@app.on_event("shutdown")
async def shutdown():
    client.close()
