from uuid import uuid4
from tests.factories import PASSWORD, user_payload

API = "/api/v1"
USERS = f"{API}/users"


def test_admin_creates_user_and_response_hides_secrets(client, admin):
    payload = user_payload("RECEPTIONIST")
    resp = client.post(USERS, json=payload, headers=admin.headers)
    assert resp.status_code == 201
    body = resp.json()
    assert body["id"]
    assert body["email"] == payload["email"]
    assert body["role"] == "RECEPTIONIST"
    assert body["active"] is True
    assert "password" not in body
    assert "password_hash" not in body


def test_doctor_cannot_create_user(client, doctor):
    resp = client.post(USERS, json=user_payload(), headers=doctor.headers)
    assert resp.status_code == 403


def test_receptionist_cannot_create_user(client, receptionist):
    resp = client.post(USERS, json=user_payload(), headers=receptionist.headers)
    assert resp.status_code == 403


def test_create_user_without_token_returns_401(client):
    assert client.post(USERS, json=user_payload()).status_code == 401


def test_create_user_with_duplicate_email_returns_409(client, admin):
    payload = user_payload()
    client.post(USERS, json=payload, headers=admin.headers)
    resp = client.post(USERS, json=payload, headers=admin.headers)
    assert resp.status_code == 409


def test_create_user_with_weak_password_returns_422(client, admin):
    resp = client.post(USERS, json=user_payload(password="curta"), headers=admin.headers)
    assert resp.status_code == 422


def test_create_doctor_user_without_doctor_link_returns_422(client, admin):
    resp = client.post(USERS, json=user_payload("DOCTOR"), headers=admin.headers)
    assert resp.status_code == 422


def test_email_is_stored_in_lowercase(client, admin):
    payload = user_payload(email="MaiusculasNoEmail@Test.Local")
    assert client.post(USERS, json=payload, headers=admin.headers).status_code == 201
    login = client.post(f"{API}/auth/login", json={"email": "maiusculasnoemail@test.local", "password": PASSWORD})
    assert login.status_code == 200


def _login(client, email, password):
    return client.post(f"{API}/auth/login", json={"email": email, "password": password})


def test_admin_lists_users_paginated(client, admin):
    resp = client.get(f"{USERS}?limit=5", headers=admin.headers)
    assert resp.status_code == 200
    body = resp.json()
    assert set(body) == {"items", "total", "limit", "offset"}
    assert body["total"] >= 1


def test_receptionist_cannot_list_users(client, receptionist):
    assert client.get(USERS, headers=receptionist.headers).status_code == 403


def test_admin_deactivates_user_and_login_is_refused(client, admin):
    payload = user_payload()
    created = client.post(USERS, json=payload, headers=admin.headers).json()
    resp = client.post(f"{USERS}/{created['id']}/deactivate", headers=admin.headers)
    assert resp.status_code == 200
    assert resp.json()["active"] is False
    assert _login(client, payload["email"], PASSWORD).status_code == 401


def test_admin_cannot_deactivate_own_account(client, admin):
    me = client.get(f"{API}/auth/me", headers=admin.headers).json()
    assert client.post(f"{USERS}/{me['id']}/deactivate", headers=admin.headers).status_code == 409


def test_receptionist_cannot_deactivate_user(client, admin, receptionist):
    created = client.post(USERS, json=user_payload(), headers=admin.headers).json()
    resp = client.post(f"{USERS}/{created['id']}/deactivate", headers=receptionist.headers)
    assert resp.status_code == 403


def test_deactivate_unknown_user_returns_404(client, admin):
    assert client.post(f"{USERS}/{uuid4()}/deactivate", headers=admin.headers).status_code == 404


def test_admin_resets_password_and_user_logs_in_with_the_new_one(client, admin):
    payload = user_payload()
    created = client.post(USERS, json=payload, headers=admin.headers).json()
    resp = client.post(
        f"{USERS}/{created['id']}/reset-password",
        json={"password": "Temporaria-2030"},
        headers=admin.headers,
    )
    assert resp.status_code == 204
    assert _login(client, payload["email"], PASSWORD).status_code == 401
    assert _login(client, payload["email"], "Temporaria-2030").status_code == 200


def test_reset_password_with_short_password_returns_422(client, admin):
    created = client.post(USERS, json=user_payload(), headers=admin.headers).json()
    resp = client.post(
        f"{USERS}/{created['id']}/reset-password", json={"password": "curta"}, headers=admin.headers
    )
    assert resp.status_code == 422


def test_reset_password_without_token_returns_401(client):
    assert client.post(f"{USERS}/{uuid4()}/reset-password", json={"password": "Temporaria-2030"}).status_code == 401


def test_admin_gets_user_by_id(client, admin):
    created = client.post(USERS, json=user_payload(), headers=admin.headers).json()
    resp = client.get(f"{USERS}/{created['id']}", headers=admin.headers)
    assert resp.status_code == 200
    assert resp.json()["id"] == created["id"]
    assert "password_hash" not in resp.json()


def test_get_unknown_user_returns_404(client, admin):
    assert client.get(f"{USERS}/{uuid4()}", headers=admin.headers).status_code == 404
