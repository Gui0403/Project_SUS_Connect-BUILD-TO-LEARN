"""Painel: contagens agregadas. Testes de API (precisam do Postgres de teste)."""

from tests.factories import patient_payload

API = "/api/v1"
SUMMARY = f"{API}/dashboard/summary"
PATIENTS = f"{API}/patients"


def _summary(client, actor):
    resp = client.get(SUMMARY, headers=actor.headers)
    assert resp.status_code == 200, resp.text
    return resp.json()


def test_summary_requires_authentication(client):
    assert client.get(SUMMARY).status_code == 401


def test_every_staff_role_can_read_the_summary(client, admin, doctor, receptionist):
    for actor in (admin, doctor, receptionist):
        assert client.get(SUMMARY, headers=actor.headers).status_code == 200


def test_empty_database_returns_zeros(client, receptionist):
    body = _summary(client, receptionist)
    assert body == {
        "patients": {"active": 0, "inactive": 0},
        "appointments": {"scheduled": 0, "completed": 0, "cancelled": 0, "upcoming": 0},
    }


def test_counts_active_and_inactive_patients(client, receptionist):
    first = client.post(PATIENTS, json=patient_payload(), headers=receptionist.headers).json()
    client.post(PATIENTS, json=patient_payload(), headers=receptionist.headers)
    assert client.delete(f"{PATIENTS}/{first['id']}", headers=receptionist.headers).status_code in (200, 204)
    body = _summary(client, receptionist)
    assert body["patients"] == {"active": 1, "inactive": 1}


def test_counts_scheduled_appointment_as_upcoming(client, receptionist, scheduled_appointment):
    body = _summary(client, receptionist)
    assert body["appointments"]["scheduled"] == 1
    assert body["appointments"]["upcoming"] == 1


def test_summary_does_not_create_read_audit_entries(client, admin, receptionist, scheduled_appointment):
    _summary(client, admin)
    logs = client.get(f"{API}/audit-logs", headers=admin.headers)
    assert logs.status_code == 200
    assert [item for item in logs.json()["items"] if item["resource_type"] == "Dashboard"] == []
