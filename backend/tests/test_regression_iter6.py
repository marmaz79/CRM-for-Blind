"""Regression tests for iteration 6 (code-quality refactor pass).
Covers: auth, customers CRUD, leads CRUD + stage patch, funnels round-trip
with sections, payments CRUD + dashboard stats.
"""
import os
import pytest
import requests
from pathlib import Path

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")
if not BASE_URL:
    for line in Path("/app/frontend/.env").read_text().splitlines():
        if line.startswith("REACT_APP_BACKEND_URL="):
            BASE_URL = line.split("=", 1)[1].strip()
BASE_URL = BASE_URL.rstrip("/")

ADMIN_EMAIL = "mazonimariano79@gmail.com"
ADMIN_PASSWORD = "Admin1234!"


@pytest.fixture(scope="module")
def client():
    s = requests.Session()
    r = s.post(f"{BASE_URL}/api/auth/login",
               json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
    assert r.status_code == 200, f"Login failed: {r.status_code} {r.text}"
    return s


# ---------------- Auth ----------------
def test_auth_login_and_me(client):
    r = client.get(f"{BASE_URL}/api/auth/me", timeout=15)
    assert r.status_code == 200
    d = r.json()
    assert d.get("email") == ADMIN_EMAIL
    assert d.get("role") == "admin"


# ---------------- Customers CRUD ----------------
def test_customers_crud(client):
    payload = {"name": "TEST_Customer_Iter6", "email": "test_iter6@example.com",
               "phone": "1234567890", "company": "TEST Co"}
    r = client.post(f"{BASE_URL}/api/customers", json=payload, timeout=15)
    assert r.status_code == 200, r.text
    cid = r.json()["id"]
    assert r.json()["name"] == payload["name"]

    r = client.get(f"{BASE_URL}/api/customers", timeout=15)
    assert r.status_code == 200
    assert any(c["id"] == cid for c in r.json())

    r = client.delete(f"{BASE_URL}/api/customers/{cid}", timeout=15)
    assert r.status_code == 200


# ---------------- Leads CRUD + PATCH stage ----------------
def test_leads_crud_and_stage(client):
    payload = {"title": "TEST_Lead_Iter6", "name": "TEST_Lead_Iter6",
               "email": "lead_iter6@example.com", "phone": "555",
               "source": "test", "stage": "nuovo"}
    r = client.post(f"{BASE_URL}/api/leads", json=payload, timeout=15)
    assert r.status_code == 200, r.text
    lid = r.json()["id"]
    assert r.json()["stage"] == "nuovo"

    r = client.patch(f"{BASE_URL}/api/leads/{lid}/stage",
                     json={"stage": "qualificato"}, timeout=15)
    assert r.status_code == 200, r.text
    assert r.json()["stage"] == "qualificato"

    r = client.get(f"{BASE_URL}/api/leads", timeout=15)
    assert r.status_code == 200
    ids = {le["id"] for le in r.json()}
    assert lid in ids

    r = client.delete(f"{BASE_URL}/api/leads/{lid}", timeout=15)
    assert r.status_code == 200


# ---------------- Funnels round-trip with sections ----------------
def test_funnels_sections_roundtrip(client):
    payload = {
        "name": "TEST_Iter6_Funnel",
        "description": "regression",
        "steps": [
            {
                "title": "Landing", "type": "optin", "url": "/l",
                "visits": 10, "conversions": 2,
                "sections": [
                    {"id": "s1", "type": "hero", "headline": "H1", "subheadline": "sub"},
                    {"id": "s2", "type": "features",
                     "items": [{"title": "F1", "body": "b1"}, {"title": "F2", "body": "b2"}]},
                ],
            }
        ],
    }
    r = client.post(f"{BASE_URL}/api/funnels", json=payload, timeout=15)
    assert r.status_code == 200, r.text
    fid = r.json()["id"]

    r = client.get(f"{BASE_URL}/api/funnels/{fid}", timeout=15)
    assert r.status_code == 200
    d = r.json()
    secs = d["steps"][0].get("sections", [])
    assert len(secs) == 2
    assert secs[0]["type"] == "hero"
    assert secs[0]["headline"] == "H1"
    assert secs[1]["type"] == "features"
    assert len(secs[1]["items"]) == 2

    r = client.delete(f"{BASE_URL}/api/funnels/{fid}", timeout=15)
    assert r.status_code == 200


# ---------------- Payments CRUD + dashboard stats ----------------
def test_payments_crud_and_dashboard(client):
    # Baseline stats
    r = client.get(f"{BASE_URL}/api/stats/dashboard", timeout=15)
    assert r.status_code == 200, r.text
    base = r.json()
    assert "total_paid" in base
    assert "total_pending" in base
    assert "payments_count" in base

    payload = {"customer_name": "TEST_PayCust_Iter6", "amount": 123.45,
               "status": "paid", "description": "regression payment"}
    r = client.post(f"{BASE_URL}/api/payments", json=payload, timeout=15)
    assert r.status_code == 200, r.text
    pid = r.json()["id"]
    assert r.json()["amount"] == 123.45

    r = client.get(f"{BASE_URL}/api/payments", timeout=15)
    assert r.status_code == 200
    assert any(p["id"] == pid for p in r.json())

    r = client.get(f"{BASE_URL}/api/stats/dashboard", timeout=15)
    assert r.status_code == 200
    new = r.json()
    assert new["payments_count"] >= base["payments_count"] + 1
    assert new["total_paid"] >= base["total_paid"] + 123.45 - 0.01

    r = client.delete(f"{BASE_URL}/api/payments/{pid}", timeout=15)
    assert r.status_code == 200
