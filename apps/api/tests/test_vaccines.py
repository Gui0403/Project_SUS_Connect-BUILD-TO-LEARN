from tests.factories import vaccine_payload

API = "/api/v1"


def _url(patient):
    return f"{API}/patients/{patient['id']}/vaccines"


def test_doctor_registers_vaccine(client, doctor, patient):
    resp = client.post(_url(patient), json=vaccine_payload(), headers=doctor.headers)
    assert resp.status_code == 201
    assert resp.json()["vaccine_name"] == "Influenza"
    assert resp.json()["patient_id"] == patient["id"]


def test_receptionist_cannot_register_vaccine(client, receptionist, patient):
    resp = client.post(_url(patient), json=vaccine_payload(), headers=receptionist.headers)
    assert resp.status_code == 403


def test_vaccine_applied_in_the_future_is_rejected(client, doctor, patient):
    resp = client.post(
        _url(patient), json=vaccine_payload(applied_at="2099-01-01"), headers=doctor.headers
    )
    assert resp.status_code == 422


def test_vaccine_on_deactivated_patient_conflicts(client, receptionist, doctor, patient):
    client.delete(f"{API}/patients/{patient['id']}", headers=receptionist.headers)
    resp = client.post(_url(patient), json=vaccine_payload(), headers=doctor.headers)
    assert resp.status_code == 409


def test_doctor_lists_vaccines_with_total(client, doctor, patient):
    client.post(_url(patient), json=vaccine_payload(), headers=doctor.headers)
    client.post(_url(patient), json=vaccine_payload(vaccine_name="Hepatite B"), headers=doctor.headers)
    resp = client.get(_url(patient) + "?limit=1", headers=doctor.headers)
    assert resp.status_code == 200
    assert resp.json()["total"] == 2
    assert len(resp.json()["items"]) == 1


def test_receptionist_cannot_list_vaccines(client, receptionist, patient):
    assert client.get(_url(patient), headers=receptionist.headers).status_code == 403
