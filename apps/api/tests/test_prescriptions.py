from tests.factories import prescription_payload

API = "/api/v1"


def _issue_url(appointment):
    return f"{API}/appointments/{appointment['id']}/prescriptions"


def _list_url(patient):
    return f"{API}/patients/{patient['id']}/prescriptions"


def test_doctor_issues_prescription_on_own_scheduled_appointment(client, doctor, scheduled_appointment):
    resp = client.post(_issue_url(scheduled_appointment), json=prescription_payload(), headers=doctor.headers)
    assert resp.status_code == 201
    body = resp.json()
    assert body["appointment_id"] == scheduled_appointment["id"]
    assert len(body["items"]) == 1


def test_other_doctor_cannot_issue_prescription(client, other_doctor, scheduled_appointment):
    resp = client.post(_issue_url(scheduled_appointment), json=prescription_payload(), headers=other_doctor.headers)
    assert resp.status_code == 403


def test_receptionist_cannot_issue_prescription(client, receptionist, scheduled_appointment):
    resp = client.post(_issue_url(scheduled_appointment), json=prescription_payload(), headers=receptionist.headers)
    assert resp.status_code == 403


def test_cannot_issue_prescription_on_cancelled_appointment(client, receptionist, doctor, scheduled_appointment):
    client.post(f"{API}/appointments/{scheduled_appointment['id']}/cancel", headers=receptionist.headers)
    resp = client.post(_issue_url(scheduled_appointment), json=prescription_payload(), headers=doctor.headers)
    assert resp.status_code == 409


def test_empty_prescription_is_rejected(client, doctor, scheduled_appointment):
    resp = client.post(_issue_url(scheduled_appointment), json={"items": []}, headers=doctor.headers)
    assert resp.status_code == 422


def test_doctor_lists_patient_prescriptions(client, doctor, scheduled_appointment, patient):
    client.post(_issue_url(scheduled_appointment), json=prescription_payload(), headers=doctor.headers)
    resp = client.get(_list_url(patient), headers=doctor.headers)
    assert resp.status_code == 200
    assert resp.json()["total"] == 1


def test_receptionist_cannot_list_prescriptions(client, receptionist, patient):
    assert client.get(_list_url(patient), headers=receptionist.headers).status_code == 403
