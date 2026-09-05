"""Backend tests for FunnelStep.sections field (Page Builder)."""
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
    assert r.status_code == 200, r.text
    return s


@pytest.fixture(scope="module")
def created():
    return []


def test_create_funnel_with_sections(client, created):
    payload = {
        "name": "TEST_SectionsFunnel",
        "description": "sections test",
        "steps": [
            {
                "title": "Landing", "type": "optin",
                "sections": [
                    {"id": "a", "type": "hero", "headline": "Ciao", "subheadline": "Sub", "cta": "Vai"},
                    {"id": "b", "type": "features", "title": "X",
                     "items": [{"title": "A", "desc": "B"}]},
                ],
            }
        ],
    }
    r = client.post(f"{BASE_URL}/api/funnels", json=payload, timeout=15)
    assert r.status_code == 200, r.text
    d = r.json()
    assert len(d["steps"]) == 1
    secs = d["steps"][0]["sections"]
    assert len(secs) == 2
    assert secs[0]["type"] == "hero"
    assert secs[0]["headline"] == "Ciao"
    assert secs[1]["type"] == "features"
    assert secs[1]["items"][0]["title"] == "A"
    created.append(d["id"])


def test_get_funnel_persists_sections(client, created):
    fid = created[0]
    r = client.get(f"{BASE_URL}/api/funnels/{fid}", timeout=15)
    assert r.status_code == 200
    d = r.json()
    secs = d["steps"][0]["sections"]
    assert len(secs) == 2
    assert secs[0]["headline"] == "Ciao"
    assert secs[1]["items"][0]["desc"] == "B"


def test_patch_updates_sections(client, created):
    fid = created[0]
    payload = {
        "name": "TEST_SectionsFunnel",
        "steps": [
            {
                "title": "Landing v2", "type": "optin",
                "sections": [
                    {"id": "c", "type": "cta", "headline": "Ora!", "cta": "Compra"},
                ],
            }
        ],
    }
    r = client.patch(f"{BASE_URL}/api/funnels/{fid}", json=payload, timeout=15)
    assert r.status_code == 200, r.text
    d = r.json()
    assert len(d["steps"][0]["sections"]) == 1
    assert d["steps"][0]["sections"][0]["headline"] == "Ora!"
    r2 = client.get(f"{BASE_URL}/api/funnels/{fid}", timeout=15)
    assert r2.json()["steps"][0]["sections"][0]["cta"] == "Compra"


def test_backward_compat_no_sections(client, created):
    payload = {"name": "TEST_NoSections", "steps": [{"title": "Only", "type": "sales"}]}
    r = client.post(f"{BASE_URL}/api/funnels", json=payload, timeout=15)
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["steps"][0]["sections"] == []
    created.append(d["id"])


def test_cleanup(client, created):
    for fid in created:
        r = client.delete(f"{BASE_URL}/api/funnels/{fid}", timeout=15)
        assert r.status_code == 200
