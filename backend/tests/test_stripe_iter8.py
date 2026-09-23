"""Iteration 8 - Stripe checkout endpoints, plan checkout, webhook, status, dashboard regression."""
import os
import pytest
import requests

BASE = os.environ.get("REACT_APP_BACKEND_URL", "https://crm-lead-hub-17.preview.emergentagent.com").rstrip("/")
API = f"{BASE}/api"
ADMIN = {"email": "mazonimariano79@gmail.com", "password": "Admin1234!"}


@pytest.fixture(scope="module")
def sess():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json=ADMIN, timeout=20)
    assert r.status_code == 200, r.text
    return s


# ---------- Plan checkout (no auth) ----------

@pytest.mark.parametrize("lookup", ["pro_monthly", "agenzia_monthly"])
def test_plan_checkout_valid(lookup):
    r = requests.post(f"{API}/payments/checkout",
                      json={"lookup_key": lookup, "origin_url": BASE}, timeout=30)
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["checkout_url"].startswith("https://checkout.stripe.com"), d
    assert d["session_id"].startswith("cs_test_"), d


def test_plan_checkout_unknown_404():
    r = requests.post(f"{API}/payments/checkout",
                      json={"lookup_key": "does_not_exist_xyz", "origin_url": BASE}, timeout=20)
    assert r.status_code == 404, r.text


# ---------- Payment CRUD + checkout ----------

def test_payment_checkout_flow(sess):
    # Create payment
    r = sess.post(f"{API}/payments",
                  json={"description": "TEST_iter8", "amount": 120.5, "customer_name": "TEST Cust"}, timeout=20)
    assert r.status_code in (200, 201), r.text
    pid = r.json()["id"]

    # Checkout
    r2 = sess.post(f"{API}/payments/{pid}/checkout", json={"origin_url": BASE}, timeout=30)
    assert r2.status_code == 200, r2.text
    d = r2.json()
    assert d["checkout_url"].startswith("https://checkout.stripe.com")
    assert d["session_id"].startswith("cs_test_")

    # Regression list contains it with method Stripe + fields set
    r3 = sess.get(f"{API}/payments", timeout=20)
    assert r3.status_code == 200
    matching = [p for p in r3.json() if p.get("id") == pid]
    assert matching, "Created payment missing from list"
    p = matching[0]
    assert p.get("method") == "Stripe"
    assert p.get("stripe_session_id", "").startswith("cs_test_")
    assert p.get("checkout_url", "").startswith("https://checkout.stripe.com")

    return pid, d["session_id"]


def test_payment_checkout_unauthenticated():
    r = requests.post(f"{API}/payments/some-id/checkout", json={"origin_url": BASE}, timeout=15)
    assert r.status_code == 401, r.text


def test_payment_checkout_amount_too_low(sess):
    r = sess.post(f"{API}/payments",
                  json={"description": "TEST_low", "amount": 0.10, "customer_name": "X"}, timeout=15)
    pid = r.json()["id"]
    r2 = sess.post(f"{API}/payments/{pid}/checkout", json={"origin_url": BASE}, timeout=20)
    assert r2.status_code == 400, r2.text


def test_payment_checkout_paid_status_400(sess):
    r = sess.post(f"{API}/payments",
                  json={"description": "TEST_paid", "amount": 50, "customer_name": "X"}, timeout=15)
    pid = r.json()["id"]
    upd = sess.patch(f"{API}/payments/{pid}",
                     json={"description": "TEST_paid", "amount": 50, "customer_name": "X", "status": "paid"},
                     timeout=15)
    assert upd.status_code == 200, upd.text
    r2 = sess.post(f"{API}/payments/{pid}/checkout", json={"origin_url": BASE}, timeout=20)
    assert r2.status_code == 400, r2.text


# ---------- Status endpoint ----------

def test_status_unknown_session_404():
    r = requests.get(f"{API}/payments/status/cs_test_invalid_xyz", timeout=15)
    assert r.status_code == 404, r.text


def test_status_valid_session(sess):
    # create fresh session
    r = sess.post(f"{API}/payments",
                  json={"description": "TEST_status", "amount": 20, "customer_name": "S"}, timeout=15)
    pid = r.json()["id"]
    r2 = sess.post(f"{API}/payments/{pid}/checkout", json={"origin_url": BASE}, timeout=20)
    sid = r2.json()["session_id"]
    r3 = requests.get(f"{API}/payments/status/{sid}", timeout=20)
    assert r3.status_code == 200, r3.text
    d = r3.json()
    assert d.get("session_id") == sid
    # status should be initiated / open, payment_status pending / unpaid
    assert d.get("status") in ("initiated", "open", "complete")
    assert d.get("payment_status") in ("pending", "unpaid", "no_payment_required")


# ---------- Webhook ----------

def test_webhook_invalid_signature():
    r = requests.post(f"{API}/stripe/webhook",
                      data=b'{"type":"x"}',
                      headers={"stripe-signature": "invalid", "content-type": "application/json"},
                      timeout=15)
    assert r.status_code == 400


def test_webhook_missing_signature():
    r = requests.post(f"{API}/stripe/webhook",
                      data=b'{"type":"x"}',
                      headers={"content-type": "application/json"},
                      timeout=15)
    assert r.status_code == 400


# ---------- Regression: dashboard + leads/customers ----------

def test_dashboard_stats(sess):
    r = sess.get(f"{API}/stats/dashboard", timeout=15)
    assert r.status_code == 200
    d = r.json()
    for k in ("total_paid", "total_pending", "stage_counts", "conversion_rate", "pipeline_value", "won_value"):
        assert k in d, f"missing {k}"


def test_leads_customers_regression(sess):
    r1 = sess.get(f"{API}/leads", timeout=15)
    assert r1.status_code == 200
    r2 = sess.get(f"{API}/customers", timeout=15)
    assert r2.status_code == 200
