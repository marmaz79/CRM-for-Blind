"""Tests for Google/Emergent Auth session flow and regression on JWT auth."""
import os
import uuid
from datetime import datetime, timezone, timedelta

import pytest
import requests
from pymongo import MongoClient

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/") if os.environ.get("REACT_APP_BACKEND_URL") else "https://crm-lead-hub-17.preview.emergentagent.com"
# Read backend/.env for Mongo access
MONGO_URL = "mongodb://localhost:27017"
DB_NAME = "test_database"

ADMIN_EMAIL = "mazonimariano79@gmail.com"
ADMIN_PASSWORD = "Admin1234!"


@pytest.fixture(scope="module")
def mongo_db():
    c = MongoClient(MONGO_URL)
    yield c[DB_NAME]
    c.close()


@pytest.fixture
def s():
    return requests.Session()


# --- Google auth session endpoint ---
class TestGoogleSessionEndpoint:
    def test_invalid_session_id_returns_401(self, s):
        r = s.post(f"{BASE_URL}/api/auth/google/session", json={"session_id": "obviously-fake-xyz"})
        assert r.status_code == 401, f"expected 401, got {r.status_code}: {r.text}"

    def test_missing_session_id_returns_422(self, s):
        r = s.post(f"{BASE_URL}/api/auth/google/session", json={})
        assert r.status_code == 422


# --- Session cookie based /me ---
class TestSessionCookieMe:
    def test_me_with_fake_mongo_session(self, s, mongo_db):
        # Create a user directly
        user_id = str(uuid.uuid4())
        email = f"TEST_google_{uuid.uuid4().hex[:8]}@example.com"
        mongo_db.users.insert_one({
            "id": user_id,
            "email": email,
            "name": "TEST Google User",
            "role": "user",
            "auth_provider": "google",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        # Insert session
        session_token = f"TEST_sess_{uuid.uuid4().hex}"
        mongo_db.user_sessions.insert_one({
            "session_token": session_token,
            "user_id": user_id,
            "email": email,
            "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
            "created_at": datetime.now(timezone.utc),
        })
        try:
            r = s.get(f"{BASE_URL}/api/auth/me", cookies={"session_token": session_token})
            assert r.status_code == 200, r.text
            data = r.json()
            assert data["email"] == email
            assert data["id"] == user_id

            # Logout deletes session
            r2 = s.post(f"{BASE_URL}/api/auth/logout", cookies={"session_token": session_token})
            assert r2.status_code == 200
            # After delete, session should not be in DB
            assert mongo_db.user_sessions.find_one({"session_token": session_token}) is None
            # /me with same token now 401
            r3 = s.get(f"{BASE_URL}/api/auth/me", cookies={"session_token": session_token})
            assert r3.status_code == 401
        finally:
            mongo_db.user_sessions.delete_many({"session_token": session_token})
            mongo_db.users.delete_one({"id": user_id})

    def test_expired_session_returns_401(self, s, mongo_db):
        user_id = str(uuid.uuid4())
        email = f"TEST_exp_{uuid.uuid4().hex[:8]}@example.com"
        mongo_db.users.insert_one({
            "id": user_id, "email": email, "name": "Exp", "role": "user",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        session_token = f"TEST_expired_{uuid.uuid4().hex}"
        mongo_db.user_sessions.insert_one({
            "session_token": session_token,
            "user_id": user_id,
            "email": email,
            "expires_at": datetime.now(timezone.utc) - timedelta(hours=1),
            "created_at": datetime.now(timezone.utc) - timedelta(days=8),
        })
        try:
            r = s.get(f"{BASE_URL}/api/auth/me", cookies={"session_token": session_token})
            assert r.status_code == 401
        finally:
            mongo_db.user_sessions.delete_many({"session_token": session_token})
            mongo_db.users.delete_one({"id": user_id})


# --- JWT regression ---
class TestJWTRegression:
    def test_email_password_login_and_me(self, s):
        r = s.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200, r.text
        # cookie set
        assert "access_token" in s.cookies.get_dict()
        r2 = s.get(f"{BASE_URL}/api/auth/me")
        assert r2.status_code == 200
        assert r2.json()["email"] == ADMIN_EMAIL
        assert r2.json()["role"] == "admin"
        # logout
        r3 = s.post(f"{BASE_URL}/api/auth/logout")
        assert r3.status_code == 200


# --- Mongo TTL index ---
class TestTTLIndex:
    def test_user_sessions_has_ttl_index(self, mongo_db):
        idx = mongo_db.user_sessions.index_information()
        found = False
        for _name, info in idx.items():
            keys = info.get("key", [])
            if keys and keys[0][0] == "expires_at" and info.get("expireAfterSeconds") == 0:
                found = True
                break
        assert found, f"TTL index on expires_at not found. Indexes: {idx}"

    def test_user_sessions_has_unique_session_token(self, mongo_db):
        idx = mongo_db.user_sessions.index_information()
        found = False
        for _name, info in idx.items():
            keys = info.get("key", [])
            if keys and keys[0][0] == "session_token" and info.get("unique"):
                found = True
                break
        assert found
