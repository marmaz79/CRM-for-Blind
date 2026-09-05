"""Backend tests for Payments CRUD and Dashboard totals."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL") or "https://crm-lead-hub-17.preview.emergentagent.com"
BASE_URL = BASE_URL.rstrip("/")

ADMIN_EMAIL = "mazonimariano79@gmail.com"
ADMIN_PASSWORD = "Admin1234!"


@pytest.fixture(scope="module")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"Login failed: {r.status_code} {r.text}"
    tok = r.json().get("access_token")
    if tok:
        s.headers["Authorization"] = f"Bearer {tok}"
    return s


@pytest.fixture(scope="module")
def created_ids():
    return []


# --- Auth sanity ---
def test_login_ok(client):
    r = client.get(f"{BASE_URL}/api/auth/me")
    assert r.status_code == 200
    assert r.json()["email"] == ADMIN_EMAIL


# --- Payments CRUD ---
def test_create_payment_pending(client, created_ids):
    r = client.post(f"{BASE_URL}/api/payments", json={
        "description": "TEST_pending_payment",
        "amount": 150.5,
        "status": "pending",
        "customer_name": "TEST_customer",
    })
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["description"] == "TEST_pending_payment"
    assert data["amount"] == 150.5
    assert data["status"] == "pending"
    assert data.get("paid_at") in (None, "")
    assert "id" in data and "owner_id" in data and "created_at" in data
    created_ids.append(data["id"])


def test_create_payment_paid_autosets_paid_at(client, created_ids):
    r = client.post(f"{BASE_URL}/api/payments", json={
        "description": "TEST_paid_payment",
        "amount": 300.0,
        "status": "paid",
    })
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "paid"
    assert data.get("paid_at"), "paid_at should be auto-set when status=paid"
    created_ids.append(data["id"])


def test_list_payments_owner_scoped(client, created_ids):
    r = client.get(f"{BASE_URL}/api/payments")
    assert r.status_code == 200
    items = r.json()
    assert isinstance(items, list)
    ids = {p["id"] for p in items}
    for cid in created_ids:
        assert cid in ids


def test_patch_payment_transition_to_paid_sets_paid_at(client, created_ids):
    pid = created_ids[0]  # pending
    r = client.patch(f"{BASE_URL}/api/payments/{pid}", json={
        "description": "TEST_pending_payment",
        "amount": 150.5,
        "status": "paid",
    })
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["status"] == "paid"
    assert data.get("paid_at"), "paid_at must be set on transition to paid"


def test_dashboard_totals_include_payments(client):
    r = client.get(f"{BASE_URL}/api/stats/dashboard")
    assert r.status_code == 200
    d = r.json()
    for k in ("total_paid", "total_pending", "payments_count"):
        assert k in d, f"missing {k}"
    assert d["total_paid"] >= 300.0 + 150.5  # both now paid
    assert d["payments_count"] >= 2


def test_delete_payments(client, created_ids):
    for pid in created_ids:
        r = client.delete(f"{BASE_URL}/api/payments/{pid}")
        assert r.status_code == 200
        # verify gone
        r2 = client.patch(f"{BASE_URL}/api/payments/{pid}", json={
            "description": "x", "amount": 1, "status": "pending"
        })
        assert r2.status_code == 404


# --- Regression on other endpoints ---
def test_regression_customers(client):
    r = client.get(f"{BASE_URL}/api/customers")
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_regression_leads(client):
    r = client.get(f"{BASE_URL}/api/leads")
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_regression_funnels(client):
    r = client.get(f"{BASE_URL}/api/funnels")
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_regression_bookings(client):
    r = client.get(f"{BASE_URL}/api/bookings")
    assert r.status_code == 200
    assert isinstance(r.json(), list)
