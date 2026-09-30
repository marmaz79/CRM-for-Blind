"""Iteration 9 tests: public bookings + Stripe consultation + reels chunked upload + Ayrshare fallback + cron."""
import os
import io
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://crm-lead-hub-17.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"
ADMIN_EMAIL = "mazonimariano79@gmail.com"
ADMIN_PASSWORD = "Admin1234!"
CRON_SECRET = "CcDlNYo6YjNDyXjePj0qgr-Cx3ECQrITQW-OKhmpYXQ"


@pytest.fixture(scope="module")
def admin_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=30)
    assert r.status_code == 200, r.text
    return s


@pytest.fixture(scope="module")
def anon():
    return requests.Session()


# ---------- Public Bookings + Stripe ----------
class TestPublicBooking:
    booking_id = None
    checkout_url = None
    session_id = None

    def test_create_booking(self, anon, admin_session):
        payload = {
            "name": "TEST_Iter9 Visitor",
            "email": "delivered@resend.dev",
            "topic": "TEST_iter9 topic",
            "scheduled_at": "2026-12-15T10:30:00Z",
            "origin_url": BASE_URL,
        }
        r = anon.post(f"{API}/bookings", json=payload, timeout=60)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["id"] and d["payment_status"] == "pending" and d["price"] == 99
        assert d["checkout_url"].startswith("https://checkout.stripe.com")
        TestPublicBooking.booking_id = d["id"]
        TestPublicBooking.checkout_url = d["checkout_url"]

        # give background email task a moment
        time.sleep(3)

        # Admin GET /api/bookings should contain this booking with emails_sent
        rl = admin_session.get(f"{API}/bookings", timeout=30)
        assert rl.status_code == 200
        found = next((b for b in rl.json() if b["id"] == TestPublicBooking.booking_id), None)
        assert found is not None
        assert found["payment_status"] == "pending"
        assert len(found.get("emails_sent") or []) >= 1
        TestPublicBooking.session_id = found.get("stripe_session_id")
        assert TestPublicBooking.session_id

        # Admin GET /api/payments should have new consulenza payment
        rp = admin_session.get(f"{API}/payments", timeout=30)
        assert rp.status_code == 200
        payment = next((p for p in rp.json()
                        if p.get("booking_id") == TestPublicBooking.booking_id), None)
        assert payment is not None
        assert payment["amount"] == 99
        assert payment["status"] == "pending"
        assert payment["method"] == "Stripe"
        assert payment["description"].startswith("Consulenza —")

    def test_pay_link_existing(self, anon):
        assert TestPublicBooking.booking_id
        r = anon.get(f"{API}/bookings/{TestPublicBooking.booking_id}/pay", timeout=30)
        assert r.status_code == 200
        d = r.json()
        assert d["paid"] is False
        assert d["checkout_url"].startswith("https://checkout.stripe.com")

    def test_pay_link_unknown(self, anon):
        r = anon.get(f"{API}/bookings/nope-{uuid.uuid4()}/pay", timeout=30)
        assert r.status_code == 404

    def test_payment_status_pending(self, anon):
        assert TestPublicBooking.session_id
        r = anon.get(f"{API}/payments/status/{TestPublicBooking.session_id}", timeout=30)
        assert r.status_code == 200
        d = r.json()
        assert d["payment_status"] in ("pending", "unpaid", "initiated")


# ---------- Reels ----------
class TestReels:
    reel_id = None
    original_bytes = None

    def test_init_bad_ext(self, admin_session):
        r = admin_session.post(f"{API}/reels/upload/init",
                                json={"filename": "x.txt", "size": 1000}, timeout=30)
        assert r.status_code == 400

    def test_chunked_upload_and_media(self, admin_session):
        # ~250KB deterministic pseudo-random content
        payload_bytes = os.urandom(250_000)
        TestReels.original_bytes = payload_bytes
        chunk_size = 100_000
        chunks = [payload_bytes[i:i + chunk_size] for i in range(0, len(payload_bytes), chunk_size)]

        # init
        r = admin_session.post(f"{API}/reels/upload/init",
                                json={"filename": "TEST_iter9.mp4", "size": len(payload_bytes)}, timeout=30)
        assert r.status_code == 200
        upload_id = r.json()["upload_id"]

        # upload chunks
        for i, c in enumerate(chunks):
            rr = admin_session.post(
                f"{API}/reels/upload/chunk",
                data={"upload_id": upload_id, "index": str(i)},
                files={"chunk": (f"part{i}", io.BytesIO(c), "application/octet-stream")},
                timeout=60,
            )
            assert rr.status_code == 200 and rr.json()["ok"] is True

        # complete with wrong total_chunks -> 400
        bad = admin_session.post(f"{API}/reels/upload/complete",
                                  json={"upload_id": upload_id, "filename": "TEST_iter9.mp4",
                                        "total_chunks": len(chunks) + 5}, timeout=30)
        assert bad.status_code == 400

        # complete correctly
        r = admin_session.post(f"{API}/reels/upload/complete",
                                json={"upload_id": upload_id, "filename": "TEST_iter9.mp4",
                                      "total_chunks": len(chunks)}, timeout=120)
        assert r.status_code == 200, r.text
        reel = r.json()
        assert reel["status"] == "bozza"
        assert reel["media_url"].endswith(f"/api/media/{reel['id']}.mp4")
        TestReels.reel_id = reel["id"]

        # GET media (unauth) - full
        media_url = reel["media_url"]
        rg = requests.get(media_url, timeout=60)
        assert rg.status_code == 200
        assert rg.headers.get("Content-Type", "").startswith("video/mp4")
        assert rg.content == payload_bytes  # byte-exact

        # Range request
        rr = requests.get(media_url, headers={"Range": "bytes=0-99"}, timeout=60)
        assert rr.status_code == 206
        assert len(rr.content) == 100
        assert rr.content == payload_bytes[:100]
        assert "bytes 0-99/" in rr.headers.get("Content-Range", "")

    def test_list_and_update_reel(self, admin_session):
        r = admin_session.get(f"{API}/reels", timeout=30)
        assert r.status_code == 200
        assert any(x["id"] == TestReels.reel_id for x in r.json())

        r = admin_session.patch(f"{API}/reels/{TestReels.reel_id}", json={
            "title": "TEST_iter9 title",
            "caption": "hello",
            "platforms": ["instagram", "tiktok", "bogus"],
            "scheduled_at": "2026-12-01T10:00:00Z",
        }, timeout=30)
        assert r.status_code == 200
        d = r.json()
        assert d["title"] == "TEST_iter9 title"
        assert d["caption"] == "hello"
        assert set(d["platforms"]) == {"instagram", "tiktok"}
        assert d["scheduled_at"] == "2026-12-01T10:00:00Z"

        # clear schedule
        r = admin_session.patch(f"{API}/reels/{TestReels.reel_id}",
                                json={"scheduled_at": ""}, timeout=30)
        assert r.status_code == 200
        assert r.json()["scheduled_at"] is None
        # re-set for publish test
        admin_session.patch(f"{API}/reels/{TestReels.reel_id}",
                             json={"scheduled_at": "2026-12-01T10:00:00Z"}, timeout=30)

    def test_publish_no_platforms(self, admin_session):
        # create a second reel with no platforms
        r = admin_session.patch(f"{API}/reels/{TestReels.reel_id}", json={"platforms": []}, timeout=30)
        assert r.status_code == 200
        rp = admin_session.post(f"{API}/reels/{TestReels.reel_id}/publish", timeout=30)
        assert rp.status_code == 400
        # restore
        admin_session.patch(f"{API}/reels/{TestReels.reel_id}",
                             json={"platforms": ["instagram"]}, timeout=30)

    def test_publish_no_ayrshare(self, admin_session):
        r = admin_session.post(f"{API}/reels/{TestReels.reel_id}/publish", timeout=30)
        assert r.status_code == 503
        assert "Ayrshare non configurato" in r.text

    def test_social_profiles(self, admin_session):
        r = admin_session.get(f"{API}/social/profiles", timeout=30)
        assert r.status_code == 200
        d = r.json()
        assert d["configured"] is False
        assert d["accounts"] == []

    def test_reels_sync_now(self, admin_session):
        r = admin_session.post(f"{API}/reels/sync", timeout=30)
        assert r.status_code == 200
        assert r.json()["ok"] is True

    def test_delete_reel(self, admin_session):
        r = admin_session.delete(f"{API}/reels/{TestReels.reel_id}", timeout=30)
        assert r.status_code == 200 and r.json()["ok"] is True
        rl = admin_session.get(f"{API}/reels", timeout=30)
        assert not any(x["id"] == TestReels.reel_id for x in rl.json())
        # media should 404
        rm = requests.get(f"{BASE_URL}/api/media/{TestReels.reel_id}.mp4", timeout=30)
        assert rm.status_code == 404


class TestCronAndAuth:
    def test_unauth_reels_list(self):
        r = requests.get(f"{API}/reels", timeout=30)
        assert r.status_code == 401

    def test_cron_no_auth(self):
        r = requests.post(f"{API}/cron/reels-sync", timeout=30)
        assert r.status_code == 401

    def test_cron_with_auth(self):
        r = requests.post(
            f"{API}/cron/reels-sync",
            headers={"Authorization": f"Bearer {CRON_SECRET}", "X-Webhook-Id": f"test-{uuid.uuid4()}"},
            timeout=30,
        )
        assert r.status_code == 200
        assert r.json()["accepted"] is True
