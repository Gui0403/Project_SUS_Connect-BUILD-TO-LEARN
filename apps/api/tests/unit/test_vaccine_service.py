import uuid
from datetime import date, datetime, timedelta, timezone

import pytest

from app.application.actor import Actor
from app.application.vaccine_service import VaccineService
from app.domain.errors import ConflictError, InvalidDataError, NotFoundError
from app.domain.patient import Patient, Sex
from app.domain.vaccine import VaccineData
from tests.unit.fakes import (
    FakeUnitOfWork,
    InMemoryPatientRepository,
    InMemoryVaccineRepository,
)

TODAY = date(2026, 12, 15)
NOW = datetime(2026, 12, 15, 12, 0, tzinfo=timezone.utc)


def make_patient(active=True) -> Patient:
    return Patient(
        id=uuid.uuid4(),
        full_name="Paciente Teste",
        cpf=str(uuid.uuid4().int)[:11].zfill(11),
        cns=None,
        birth_date=date(1990, 1, 1),
        sex=Sex.F,
        phone=None,
        email=None,
        address=None,
        active=active,
    )


def data(**overrides) -> VaccineData:
    values = dict(
        vaccine_name="Influenza", dose="Dose única", lot_number="LT-1", applied_at=TODAY
    )
    values.update(overrides)
    return VaccineData(**values)


class World:
    def __init__(self):
        self.patients = InMemoryPatientRepository()
        self.vaccines = InMemoryVaccineRepository()
        self.uow = FakeUnitOfWork()
        self.service = VaccineService(
            self.vaccines, self.patients, self.uow, clock=lambda: NOW
        )
        self.patient = make_patient()
        self.patients.add(self.patient)
        self.doctor = Actor(user_id=uuid.uuid4(), doctor_id=uuid.uuid4())


def test_registers_vaccine_for_active_patient():
    w = World()
    vaccine = w.service.register(w.doctor, w.patient.id, data())
    assert vaccine.patient_id == w.patient.id
    assert vaccine.recorded_by == w.doctor.user_id
    assert w.vaccines.items[vaccine.id] is vaccine
    assert w.uow.commits == 1


def test_unknown_patient_is_not_found():
    w = World()
    with pytest.raises(NotFoundError):
        w.service.register(w.doctor, uuid.uuid4(), data())


def test_deactivated_patient_cannot_receive_vaccine():
    w = World()
    w.patient.active = False
    with pytest.raises(ConflictError):
        w.service.register(w.doctor, w.patient.id, data())
    assert w.uow.commits == 0


def test_blank_vaccine_name_is_invalid():
    w = World()
    with pytest.raises(InvalidDataError):
        w.service.register(w.doctor, w.patient.id, data(vaccine_name="   "))


def test_vaccine_applied_tomorrow_is_accepted_for_timezone_tolerance():
    w = World()
    w.service.register(w.doctor, w.patient.id, data(applied_at=TODAY + timedelta(days=1)))


def test_vaccine_applied_in_the_future_is_invalid():
    w = World()
    with pytest.raises(InvalidDataError):
        w.service.register(w.doctor, w.patient.id, data(applied_at=TODAY + timedelta(days=2)))


def test_lists_only_the_patients_vaccines():
    w = World()
    other = make_patient()
    w.patients.add(other)
    w.service.register(w.doctor, w.patient.id, data())
    w.service.register(w.doctor, w.patient.id, data(vaccine_name="Hepatite B"))
    w.service.register(w.doctor, other.id, data())
    items, total = w.service.list_for_patient(w.patient.id, limit=10, offset=0)
    assert total == 2
    assert {v.patient_id for v in items} == {w.patient.id}
