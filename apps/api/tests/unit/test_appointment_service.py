import uuid
from datetime import date, datetime, timezone

import pytest

from app.application.actor import Actor
from app.application.appointment_service import AppointmentService
from app.domain.appointment import AppointmentData, AppointmentStatus
from app.domain.doctor import Doctor, DoctorData
from app.domain.errors import (
    ConflictError,
    ForbiddenError,
    InvalidDataError,
    NotFoundError,
)
from app.domain.medical_record import MedicalRecord, MedicalRecordData
from app.domain.patient import Patient, PatientData, Sex
from tests.factories import valid_cpf
from tests.unit.fakes import (
    FakeUnitOfWork,
    InMemoryAppointmentRepository,
    InMemoryDoctorRepository,
    InMemoryMedicalRecordRepository,
    InMemoryPatientRepository,
)

WHEN = datetime(2030, 1, 15, 10, 0, tzinfo=timezone.utc)


class World:
    """Monta o service com tudo em memória e um paciente e um médico ativos."""

    def __init__(self):
        self.appointments = InMemoryAppointmentRepository()
        self.patients = InMemoryPatientRepository()
        self.doctors = InMemoryDoctorRepository()
        self.records = InMemoryMedicalRecordRepository()
        self.uow = FakeUnitOfWork()
        self.service = AppointmentService(
            self.appointments, self.patients, self.doctors, self.records, self.uow
        )
        self.patient = Patient.register(
            PatientData(
                "Maria Teste",
                valid_cpf(),
                None,
                date(1985, 4, 12),
                Sex.F,
                None,
                None,
                None,
            )
        )
        self.doctor = self.new_doctor("111111")
        self.patients.add(self.patient)

    def new_doctor(self, number: str) -> Doctor:
        doctor = Doctor.register(DoctorData("Dr. Teste", number, "MS", "Clínica Geral"))
        self.doctors.add(doctor)
        return doctor

    def data(self, **overrides) -> AppointmentData:
        values = dict(
            patient_id=self.patient.id,
            doctor_id=self.doctor.id,
            scheduled_at=WHEN,
            reason="Consulta",
        )
        values.update(overrides)
        return AppointmentData(**values)

    def schedule(self):
        return self.service.schedule(self.data())

    def actor(self, doctor: Doctor | None) -> Actor:
        return Actor(user_id=uuid.uuid4(), doctor_id=doctor.id if doctor else None)


def test_schedule_persists_and_commits():
    w = World()
    appointment = w.schedule()
    assert w.appointments.get(appointment.id) is appointment
    assert w.uow.commits == 1


def test_schedule_for_unknown_patient_is_not_found():
    w = World()
    with pytest.raises(NotFoundError):
        w.service.schedule(w.data(patient_id=uuid.uuid4()))


def test_schedule_for_deactivated_patient_is_a_conflict():
    w = World()
    w.patient.deactivate()
    with pytest.raises(ConflictError):
        w.schedule()


def test_schedule_with_deactivated_doctor_is_a_conflict():
    w = World()
    w.doctor.deactivate()
    with pytest.raises(ConflictError):
        w.schedule()


def test_patient_is_checked_before_doctor():
    w = World()
    w.patient.deactivate()
    with pytest.raises(ConflictError):  # paciente desativado vence "médico inexistente"
        w.service.schedule(w.data(doctor_id=uuid.uuid4()))


def test_get_unknown_appointment_is_not_found():
    w = World()
    with pytest.raises(NotFoundError):
        w.service.get(uuid.uuid4())


def test_list_filters_by_status_and_paginates():
    w = World()
    first, second = w.schedule(), w.schedule()
    w.service.cancel(first.id)
    items, total = w.service.list(
        None, None, AppointmentStatus.SCHEDULED, limit=10, offset=0
    )
    assert total == 1 and items[0].id == second.id


def test_update_changes_the_reason():
    w = World()
    appointment = w.schedule()
    updated = w.service.update(appointment.id, w.data(reason="Retorno"))
    assert updated.reason == "Retorno"


def test_update_cannot_change_the_patient():
    w = World()
    appointment = w.schedule()
    with pytest.raises(InvalidDataError):
        w.service.update(appointment.id, w.data(patient_id=uuid.uuid4()))


def test_update_to_a_deactivated_doctor_is_a_conflict():
    w = World()
    appointment = w.schedule()
    other = w.new_doctor("222222")
    other.deactivate()
    with pytest.raises(ConflictError):
        w.service.update(appointment.id, w.data(doctor_id=other.id))


def test_update_of_a_completed_appointment_is_a_conflict_even_with_invalid_patient():
    w = World()
    appointment = w.schedule()
    w.records.add(
        MedicalRecord.register(appointment, MedicalRecordData("a", "d", None, "c"))
    )
    w.service.complete(w.actor(w.doctor), appointment.id)
    with pytest.raises(
        ConflictError
    ):  # 409 de estado vem antes do 422 de paciente diferente
        w.service.update(appointment.id, w.data(patient_id=uuid.uuid4()))


def test_cancel_scheduled_appointment():
    w = World()
    appointment = w.schedule()
    assert w.service.cancel(appointment.id).status == AppointmentStatus.CANCELLED


def test_complete_without_medical_record_is_a_conflict():
    w = World()
    appointment = w.schedule()
    with pytest.raises(ConflictError):
        w.service.complete(w.actor(w.doctor), appointment.id)


def test_complete_with_medical_record_by_the_owner():
    w = World()
    appointment = w.schedule()
    w.records.add(
        MedicalRecord.register(appointment, MedicalRecordData("a", "d", None, "c"))
    )
    done = w.service.complete(w.actor(w.doctor), appointment.id)
    assert done.status == AppointmentStatus.COMPLETED


def test_complete_by_another_doctor_is_forbidden():
    w = World()
    appointment = w.schedule()
    w.records.add(
        MedicalRecord.register(appointment, MedicalRecordData("a", "d", None, "c"))
    )
    with pytest.raises(ForbiddenError):
        w.service.complete(w.actor(w.new_doctor("333333")), appointment.id)


def test_list_from_a_date_skips_earlier_appointments():
    w = World()
    w.service.schedule(
        w.data(scheduled_at=datetime(2030, 1, 10, 10, 0, tzinfo=timezone.utc))
    )
    later = w.service.schedule(
        w.data(scheduled_at=datetime(2030, 1, 20, 10, 0, tzinfo=timezone.utc))
    )
    items, total = w.service.list(
        None,
        None,
        None,
        limit=10,
        offset=0,
        scheduled_from=datetime(2030, 1, 15, tzinfo=timezone.utc),
    )
    assert total == 1 and items[0].id == later.id


def test_list_from_a_date_requires_a_timezone():
    w = World()
    with pytest.raises(InvalidDataError):
        w.service.list(None, None, None, limit=10, offset=0, scheduled_from=datetime(2030, 1, 15))
