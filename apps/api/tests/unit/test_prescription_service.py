import uuid
from datetime import datetime, timedelta, timezone

import pytest

from app.application.actor import Actor
from app.application.prescription_service import PrescriptionService
from app.domain.appointment import Appointment, AppointmentData
from app.domain.errors import ConflictError, ForbiddenError, InvalidDataError, NotFoundError
from app.domain.prescription import MAX_ITEMS, PrescriptionItemData
from tests.unit.fakes import (
    FakeUnitOfWork,
    InMemoryAppointmentRepository,
    InMemoryPrescriptionRepository,
)


def item(**overrides) -> PrescriptionItemData:
    values = dict(
        medication="Dipirona 500 mg",
        dosage="1 comprimido",
        frequency="De 6 em 6 horas",
        duration="3 dias",
        instructions=None,
    )
    values.update(overrides)
    return PrescriptionItemData(**values)


class World:
    def __init__(self):
        self.appointments = InMemoryAppointmentRepository()
        self.prescriptions = InMemoryPrescriptionRepository()
        self.uow = FakeUnitOfWork()
        self.service = PrescriptionService(self.prescriptions, self.appointments, self.uow)
        self.doctor_id = uuid.uuid4()
        self.appointment = Appointment.schedule(
            AppointmentData(
                uuid.uuid4(),
                self.doctor_id,
                datetime.now(timezone.utc) + timedelta(days=1),
                "Consulta",
            )
        )
        self.appointments.add(self.appointment)
        self.owner = Actor(user_id=uuid.uuid4(), doctor_id=self.doctor_id)
        self.stranger = Actor(user_id=uuid.uuid4(), doctor_id=uuid.uuid4())
        self.receptionist = Actor(user_id=uuid.uuid4(), doctor_id=None)


def test_owner_issues_prescription_keeping_item_order():
    w = World()
    prescription = w.service.issue(
        w.owner, w.appointment.id, [item(medication="A"), item(medication="B")]
    )
    assert [i.medication for i in prescription.items] == ["A", "B"]
    assert prescription.patient_id == w.appointment.patient_id
    assert prescription.doctor_id == w.doctor_id
    assert w.uow.commits == 1


def test_unknown_appointment_is_not_found():
    w = World()
    with pytest.raises(NotFoundError):
        w.service.issue(w.owner, uuid.uuid4(), [item()])


def test_another_doctor_cannot_issue():
    w = World()
    with pytest.raises(ForbiddenError):
        w.service.issue(w.stranger, w.appointment.id, [item()])


def test_receptionist_cannot_issue():
    w = World()
    with pytest.raises(ForbiddenError):
        w.service.issue(w.receptionist, w.appointment.id, [item()])


def test_cancelled_appointment_cannot_receive_prescription():
    w = World()
    w.appointment.cancel()
    with pytest.raises(ConflictError):
        w.service.issue(w.owner, w.appointment.id, [item()])
    assert w.uow.commits == 0


def test_prescription_needs_at_least_one_item():
    w = World()
    with pytest.raises(InvalidDataError):
        w.service.issue(w.owner, w.appointment.id, [])


def test_prescription_cannot_exceed_the_item_limit():
    w = World()
    with pytest.raises(InvalidDataError):
        w.service.issue(w.owner, w.appointment.id, [item()] * (MAX_ITEMS + 1))


def test_item_without_dosage_is_invalid():
    w = World()
    with pytest.raises(InvalidDataError):
        w.service.issue(w.owner, w.appointment.id, [item(dosage="  ")])
