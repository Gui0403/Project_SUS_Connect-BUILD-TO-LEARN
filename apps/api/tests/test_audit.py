"""Auditoria: quem acessou o quê, quando e de onde.

Dia 5, fatia 4: estes testes foram escritos ANTES da implementação (nascem vermelhos).
As entradas são lidas pela própria API, como o ADMIN faria (GET /api/v1/audit-logs).
"""

from uuid import uuid4

import pytest
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError

from app.infrastructure.database.session import engine
from tests.factories import (
    exam_upload,
    medical_record_payload,
    patient_payload,
    unique_name,
)

API = "/api/v1"
AUDIT = f"{API}/audit-logs"
PATIENTS = f"{API}/patients"
LOGIN = f"{API}/auth/login"
LOGOUT = f"{API}/auth/logout"
ME = f"{API}/auth/me"


def _logs(client, admin, **params) -> list[dict]:
    resp = client.get(AUDIT, params={"limit": 100, **params}, headers=admin.headers)
    assert resp.status_code == 200, resp.text
    return resp.json()["items"]


def _user_id(client, actor) -> str:
    return client.get(ME, headers=actor.headers).json()["id"]


def _login(client, account) -> dict:
    resp = client.post(
        LOGIN, json={"email": account.email, "password": account.password}
    )
    assert resp.status_code == 200, resp.text
    return resp.json()


# ------------------------------------------------------------------ pacientes
def test_reading_a_patient_records_who_read_it(client, admin, doctor, patient):
    client.get(f"{PATIENTS}/{patient['id']}", headers=doctor.headers)
    entries = _logs(client, admin, patient_id=patient["id"], action="READ")
    assert len(entries) == 1
    entry = entries[0]
    assert entry["actor_id"] == _user_id(client, doctor)
    assert entry["actor_role"] == "DOCTOR"
    assert entry["resource_type"] == "Patient"
    assert entry["resource_id"] == patient["id"]
    assert entry["ip_address"]
    assert entry["occurred_at"]


def test_registering_a_patient_records_a_create_entry(
    client, admin, receptionist, patient
):
    entries = _logs(client, admin, patient_id=patient["id"], action="CREATE")
    assert len(entries) == 1
    assert entries[0]["actor_id"] == _user_id(client, receptionist)
    assert entries[0]["actor_role"] == "RECEPTIONIST"
    assert entries[0]["resource_type"] == "Patient"


def test_updating_a_patient_records_an_update_entry(
    client, admin, receptionist, patient
):
    payload = patient_payload(
        cpf=patient["cpf"], full_name=patient["full_name"], phone="67988887777"
    )
    client.put(
        f"{PATIENTS}/{patient['id']}", json=payload, headers=receptionist.headers
    )
    entries = _logs(client, admin, patient_id=patient["id"], action="UPDATE")
    assert len(entries) == 1 and entries[0]["resource_id"] == patient["id"]


def test_deactivating_a_patient_records_a_deactivate_entry(
    client, admin, receptionist, patient
):
    client.delete(f"{PATIENTS}/{patient['id']}", headers=receptionist.headers)
    entries = _logs(client, admin, patient_id=patient["id"], action="DEACTIVATE")
    assert len(entries) == 1 and entries[0]["actor_role"] == "RECEPTIONIST"


def test_searching_patients_records_a_read_for_each_patient_returned(
    client, admin, doctor, receptionist, patient
):
    name = unique_name("Buscavel")
    found = client.post(
        PATIENTS, json=patient_payload(full_name=name), headers=receptionist.headers
    ).json()
    result = client.get(PATIENTS, params={"q": name}, headers=doctor.headers).json()
    assert [p["id"] for p in result["items"]] == [found["id"]]
    assert len(_logs(client, admin, patient_id=found["id"], action="READ")) == 1
    assert (
        _logs(client, admin, patient_id=patient["id"], action="READ") == []
    )  # quem não apareceu não foi lido


def test_a_read_that_finds_nothing_records_nothing(client, admin, doctor):
    assert (
        client.get(f"{PATIENTS}/{uuid4()}", headers=doctor.headers).status_code == 404
    )
    assert _logs(client, admin, actor_id=_user_id(client, doctor), action="READ") == []


# ------------------------------------------------------------------ atendimentos e prontuário
def test_scheduling_an_appointment_records_a_create_entry(
    client, admin, scheduled_appointment
):
    entries = _logs(
        client, admin, patient_id=scheduled_appointment["patient_id"], action="CREATE"
    )
    assert any(
        e["resource_type"] == "Appointment"
        and e["resource_id"] == scheduled_appointment["id"]
        for e in entries
    )


def test_reading_an_appointment_records_a_read_entry(
    client, admin, doctor, scheduled_appointment
):
    client.get(
        f"{API}/appointments/{scheduled_appointment['id']}", headers=doctor.headers
    )
    entries = _logs(
        client, admin, patient_id=scheduled_appointment["patient_id"], action="READ"
    )
    assert any(e["resource_type"] == "Appointment" for e in entries)


def test_medical_record_create_and_read_are_audited(
    client, admin, doctor, scheduled_appointment
):
    url = f"{API}/appointments/{scheduled_appointment['id']}/medical-record"
    client.post(url, json=medical_record_payload(), headers=doctor.headers)
    client.get(url, headers=doctor.headers)
    pairs = {
        (e["action"], e["resource_type"])
        for e in _logs(client, admin, patient_id=scheduled_appointment["patient_id"])
    }
    assert ("CREATE", "MedicalRecord") in pairs and ("READ", "MedicalRecord") in pairs


def test_addendum_is_audited_with_the_patient(
    client, admin, doctor, scheduled_appointment
):
    url = f"{API}/appointments/{scheduled_appointment['id']}/medical-record"
    record = client.post(
        url, json=medical_record_payload(), headers=doctor.headers
    ).json()
    client.post(
        f"{API}/medical-records/{record['id']}/addenda",
        json={"text": "Correção."},
        headers=doctor.headers,
    )
    entries = _logs(
        client, admin, patient_id=scheduled_appointment["patient_id"], action="CREATE"
    )
    assert any(e["resource_type"] == "MedicalRecordAddendum" for e in entries)


# ------------------------------------------------------------------ exames
def test_exam_attach_and_read_are_audited(client, admin, doctor, patient):
    exam = client.post(
        f"{API}/exams", headers=doctor.headers, **exam_upload(patient["id"])
    ).json()
    client.get(f"{API}/exams/{exam['id']}", headers=doctor.headers)
    entries = _logs(client, admin, patient_id=patient["id"])
    pairs = {(e["action"], e["resource_type"]) for e in entries}
    assert ("CREATE", "Exam") in pairs and ("READ", "Exam") in pairs
    assert any(
        e["action"] == "READ" and e["resource_id"] == exam["id"] for e in entries
    )


def test_exam_download_and_listing_are_audited(client, admin, doctor, patient):
    exam = client.post(
        f"{API}/exams", headers=doctor.headers, **exam_upload(patient["id"])
    ).json()
    client.get(f"{API}/exams/{exam['id']}/file", headers=doctor.headers)
    client.get(f"{API}/patients/{patient['id']}/exams", headers=doctor.headers)
    reads = _logs(client, admin, patient_id=patient["id"], action="READ")
    assert any(
        e["resource_type"] == "ExamFile" and e["resource_id"] == exam["id"]
        for e in reads
    )
    assert any(e["resource_type"] == "Exam" and e["resource_id"] is None for e in reads)


# ------------------------------------------------------------------ acesso negado e autenticação
def test_access_denied_is_recorded_with_the_actor(
    client, admin, receptionist, doctor, scheduled_appointment
):
    url = f"{API}/appointments/{scheduled_appointment['id']}/medical-record"
    assert client.get(url, headers=receptionist.headers).status_code == 403
    entries = _logs(client, admin, action="ACCESS_DENIED")
    assert len(entries) == 1
    assert entries[0]["actor_id"] == _user_id(client, receptionist)
    assert entries[0]["actor_role"] == "RECEPTIONIST"
    assert entries[0]["resource_type"].startswith("GET /api/v1/appointments/")
    assert entries[0]["resource_type"].endswith("/medical-record")


def test_successful_login_is_recorded(client, admin, create_account):
    account = create_account()
    tokens = _login(client, account)
    user_id = client.get(
        ME, headers={"Authorization": f"Bearer {tokens['access_token']}"}
    ).json()["id"]
    entries = _logs(client, admin, actor_id=user_id, action="LOGIN_SUCCESS")
    assert len(entries) == 1 and entries[0]["ip_address"]


def test_failed_login_of_a_known_user_is_recorded_with_the_actor(
    client, admin, create_account
):
    account = create_account()
    tokens = _login(client, account)
    user_id = client.get(
        ME, headers={"Authorization": f"Bearer {tokens['access_token']}"}
    ).json()["id"]
    client.post(LOGIN, json={"email": account.email, "password": "senha-errada-123"})
    entries = _logs(client, admin, actor_id=user_id, action="LOGIN_FAILED")
    assert len(entries) == 1


def test_failed_login_of_an_unknown_email_is_recorded_without_actor(client, admin):
    client.post(
        LOGIN, json={"email": "ninguem@test.local", "password": "senha-errada-123"}
    )
    entries = _logs(client, admin, action="LOGIN_FAILED")
    assert len(entries) == 1
    assert entries[0]["actor_id"] is None and entries[0]["actor_role"] is None


def test_logout_is_recorded(client, admin, create_account):
    account = create_account()
    tokens = _login(client, account)
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}
    user_id = client.get(ME, headers=headers).json()["id"]
    client.post(
        LOGOUT, json={"refresh_token": tokens["refresh_token"]}, headers=headers
    )
    assert len(_logs(client, admin, actor_id=user_id, action="LOGOUT")) == 1


# ------------------------------------------------------------------ consulta da auditoria
def test_doctor_cannot_list_audit_logs(client, doctor):
    assert client.get(AUDIT, headers=doctor.headers).status_code == 403


def test_receptionist_cannot_list_audit_logs(client, receptionist):
    assert client.get(AUDIT, headers=receptionist.headers).status_code == 403


def test_listing_audit_logs_without_token_returns_401(client):
    assert client.get(AUDIT).status_code == 401


def test_audit_logs_are_paginated(client, admin, doctor, patient):
    for _ in range(3):
        client.get(f"{PATIENTS}/{patient['id']}", headers=doctor.headers)
    body = client.get(AUDIT, params={"limit": 2}, headers=admin.headers).json()
    assert set(body) == {"items", "total", "limit", "offset"}
    assert len(body["items"]) == 2 and body["total"] >= 3


def test_audit_logs_can_be_filtered_by_period(client, admin, doctor, patient):
    client.get(f"{PATIENTS}/{patient['id']}", headers=doctor.headers)
    future = client.get(
        AUDIT, params={"since": "2999-01-01T00:00:00+00:00"}, headers=admin.headers
    ).json()
    past = client.get(
        AUDIT, params={"until": "2000-01-01T00:00:00+00:00"}, headers=admin.headers
    ).json()
    everything = client.get(
        AUDIT, params={"since": "2000-01-01T00:00:00+00:00"}, headers=admin.headers
    ).json()
    assert future["total"] == 0 and past["total"] == 0 and everything["total"] >= 1


# ------------------------------------------------------------------ imutabilidade
def test_audit_logs_have_no_update_or_delete_endpoints(client, admin, doctor, patient):
    client.get(f"{PATIENTS}/{patient['id']}", headers=doctor.headers)
    entry_id = _logs(client, admin, patient_id=patient["id"], action="READ")[0]["id"]
    assert client.delete(f"{AUDIT}/{entry_id}", headers=admin.headers).status_code in (
        404,
        405,
    )
    assert client.put(
        f"{AUDIT}/{entry_id}", json={}, headers=admin.headers
    ).status_code in (404, 405)


def test_database_rejects_update_and_delete_of_audit_rows_even_with_direct_sql(
    client, doctor, patient
):
    client.get(
        f"{PATIENTS}/{patient['id']}", headers=doctor.headers
    )  # garante pelo menos uma linha
    with engine.begin() as conn:  # sem isto, o teste passaria "por engano" se a tabela nem existisse
        assert conn.execute(text("SELECT count(*) FROM audit_logs")).scalar() >= 1
    with pytest.raises(DBAPIError):
        with engine.begin() as conn:
            conn.execute(text("UPDATE audit_logs SET ip_address = 'adulterado'"))
    with pytest.raises(DBAPIError):
        with engine.begin() as conn:
            conn.execute(text("DELETE FROM audit_logs"))
