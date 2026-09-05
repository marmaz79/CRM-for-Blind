"""Backend tests for Funnel CRUD with new StepCard fields (url, visits, conversions)."""
import os
import pytest
import requests

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/") if os.environ.get("REACT_APP_BACKEND_URL") else None
if not BASE_URL:
    # fallback to frontend/.env
    from pathlib import Path
    for line in Path("/app/frontend/.env").read_text().splitlines():
        if line.startswith("REACT_APP_BACKEND_URL="):
            BASE_URL = line.split("=", 1)[1].strip().rstrip("/")

ADMIN_EMAIL = "mazonimariano79@gmail.com"
ADMIN_PASSWORD = "Admin1234!"


@pytest.fixture(scope="module")
def client():
    s = requests.Session()
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
    assert r.status_code == 200, f"Login failed: {r.status_code} {r.text}"
    return s


@pytest.fixture(scope="module")
def created_ids():
    return []


def test_health():
    r = requests.get(f"{BASE_URL}/api/health", timeout=10)
    assert r.status_code == 200


def test_create_funnel_with_new_fields(client, created_ids):
    payload = {
        "name": "TEST_ClickFunnels Style",
        "description": "test",
        "steps": [
            {"title": "Landing", "type": "optin", "url": "/landing", "visits": 1000, "conversions": 250, "description": "d1"},
            {"title": "Sales",   "type": "sales", "url": "/sales",   "visits": 250,  "conversions": 80,  "description": "d2"},
            {"title": "Checkout","type": "order", "url": "/checkout","visits": 80,   "conversions": 30,  "description": "d3"},
        ],
    }
    r = client.post(f"{BASE_URL}/api/funnels", json=payload, timeout=15)
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["name"] == payload["name"]
    assert len(d["steps"]) == 3
    for i, s in enumerate(d["steps"]):
        assert s["url"] == payload["steps"][i]["url"]
        assert s["visits"] == payload["steps"][i]["visits"]
        assert s["conversions"] == payload["steps"][i]["conversions"]
        assert "id" in s
    created_ids.append(d["id"])


def test_get_funnel_persists_new_fields(client, created_ids):
    fid = created_ids[0]
    r = client.get(f"{BASE_URL}/api/funnels/{fid}", timeout=15)
    assert r.status_code == 200
    d = r.json()
    assert d["steps"][0]["visits"] == 1000
    assert d["steps"][0]["url"] == "/landing"
    assert d["steps"][2]["conversions"] == 30


def test_patch_updates_new_fields(client, created_ids):
    fid = created_ids[0]
    payload = {
        "name": "TEST_ClickFunnels Style v2",
        "description": "updated",
        "steps": [
            {"title": "Landing v2", "type": "optin", "url": "/v2", "visits": 2000, "conversions": 500},
        ],
    }
    r = client.patch(f"{BASE_URL}/api/funnels/{fid}", json=payload, timeout=15)
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["name"] == "TEST_ClickFunnels Style v2"
    assert len(d["steps"]) == 1
    assert d["steps"][0]["visits"] == 2000
    assert d["steps"][0]["conversions"] == 500
    assert d["steps"][0]["url"] == "/v2"
    # GET to confirm persistence
    r2 = client.get(f"{BASE_URL}/api/funnels/{fid}", timeout=15)
    assert r2.json()["steps"][0]["visits"] == 2000


def test_create_funnel_backward_compat_without_new_fields(client, created_ids):
    """Older funnels missing url/visits/conversions should default to '' and 0."""
    payload = {
        "name": "TEST_OldStyleFunnel",
        "steps": [
            {"title": "Only title", "type": "sales"},
            {"title": "Bare step", "type": "custom", "description": "hi"},
        ],
    }
    r = client.post(f"{BASE_URL}/api/funnels", json=payload, timeout=15)
    assert r.status_code == 200, r.text
    d = r.json()
    for s in d["steps"]:
        assert s["url"] == ""
        assert s["visits"] == 0
        assert s["conversions"] == 0
    created_ids.append(d["id"])


def test_list_funnels_contains_created(client, created_ids):
    r = client.get(f"{BASE_URL}/api/funnels", timeout=15)
    assert r.status_code == 200
    ids = {f["id"] for f in r.json()}
    for fid in created_ids:
        assert fid in ids


def test_cleanup_delete(client, created_ids):
    for fid in created_ids:
        r = client.delete(f"{BASE_URL}/api/funnels/{fid}", timeout=15)
        assert r.status_code == 200
        r2 = client.get(f"{BASE_URL}/api/funnels/{fid}", timeout=15)
        assert r2.status_code == 404
