import uuid
from datetime import date, datetime, timezone

import pytest

from app.application.actor import Actor
from app.application.medical_record_service import MedicalRecordService
from app.domain.appointment import Appointment, AppointmentData
from app.domain.errors import (
    ConflictError,
    ForbiddenError,
    InvalidDataError,
    NotFoundError,
)
from app.domain.medical_record import MedicalRecordData
from tests.unit.fakes import (
    FakeUnitOfWork,
    InMemoryAppointmentRepository,
    InMemoryMedicalRecordRepository,
)

DATA = MedicalRecordData(
    "Cefaleia há três dias", "Cefaleia tensional", "G44.2", "Repouso e retorno"
)


class World:
    def __init__(self):
        self.appointments = InMemoryAppointmentRepository()
        self.records = InMemoryMedicalRecordRepository()
        self.uow = FakeUnitOfWork()
        self.service = MedicalRecordService(self.appointments, self.records, self.uow)
        self.doctor_id = uuid.uuid4()
        self.appointment = Appointment.schedule(
            AppointmentData(
                uuid.uuid4(),
                self.doctor_id,
                datetime(2030, 1, 15, tzinfo=timezone.utc),
                "Consulta",
            )
        )
        self.appointments.add(self.appointment)
        self.owner = Actor(user_id=uuid.uuid4(), doctor_id=self.doctor_id)
        self.stranger = Actor(user_id=uuid.uuid4(), doctor_id=uuid.uuid4())
        self.receptionist = Actor(user_id=uuid.uuid4(), doctor_id=None)


def test_owner_registers_the_medical_record():
    w = World()
    record = w.service.register(w.owner, w.appointment.id, DATA)
    assert record.appointment_id == w.appointment.id
    assert record.patient_id == w.appointment.patient_id
    assert w.uow.commits == 1


def test_register_for_unknown_appointment_is_not_found():
    w = World()
    with pytest.raises(NotFoundError):
        w.service.register(w.owner, uuid.uuid4(), DATA)


def test_another_doctor_cannot_register():
    w = World()
    with pytest.raises(ForbiddenError):
        w.service.register(w.stranger, w.appointment.id, DATA)


def test_user_without_doctor_profile_cannot_register():
    w = World()
    with pytest.raises(ForbiddenError):
        w.service.register(w.receptionist, w.appointment.id, DATA)


def test_second_record_for_the_same_appointment_is_a_conflict():
    w = World()
    w.service.register(w.owner, w.appointment.id, DATA)
    with pytest.raises(ConflictError):
        w.service.register(w.owner, w.appointment.id, DATA)


def test_cancelled_appointment_does_not_accept_a_record():
    w = World()
    w.appointment.cancel()
    with pytest.raises(ConflictError):
        w.service.register(w.owner, w.appointment.id, DATA)


def test_blank_fields_are_rejected_by_the_domain():
    w = World()
    with pytest.raises(InvalidDataError):
        w.service.register(
            w.owner, w.appointment.id, MedicalRecordData("", "d", None, "c")
        )


def test_get_for_appointment_without_record_is_not_found():
    w = World()
    with pytest.raises(NotFoundError):
        w.service.get_for_appointment(w.appointment.id)


def test_get_for_appointment_returns_the_record():
    w = World()
    record = w.service.register(w.owner, w.appointment.id, DATA)
    assert w.service.get_for_appointment(w.appointment.id) is record


def test_owner_adds_an_addendum_and_the_record_keeps_its_original_text():
    w = World()
    record = w.service.register(w.owner, w.appointment.id, DATA)
    _, addendum = w.service.add_addendum(
        w.owner, record.id, "Correção: dor iniciou há quatro dias."
    )
    assert record.addenda == [addendum]
    assert addendum.author_id == w.owner.user_id
    assert record.anamnesis == "Cefaleia há três dias"  # o original nunca é sobrescrito


def test_another_doctor_cannot_add_an_addendum():
    w = World()
    record = w.service.register(w.owner, w.appointment.id, DATA)
    with pytest.raises(ForbiddenError):
        w.service.add_addendum(w.stranger, record.id, "Intrometido")


def test_addendum_to_unknown_record_is_not_found():
    w = World()
    with pytest.raises(NotFoundError):
        w.service.add_addendum(w.owner, uuid.uuid4(), "texto")


def test_any_doctor_can_read_the_medical_record_of_an_appointment():
    # Matriz (architecture.md, 7.4): "Ver prontuário" é de todo DOCTOR, não só do dono.
    # Por isso a leitura não recebe ator nem confere o médico do atendimento.
    w = World()
    w.service.register(w.owner, w.appointment.id, DATA)
    record = w.service.get_for_appointment(w.appointment.id)
    assert record.appointment_id == w.appointment.id
