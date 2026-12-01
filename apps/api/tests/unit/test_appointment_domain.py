"""Máquina de estados do atendimento e regra de dono. Python puro."""

import uuid
from datetime import datetime, timezone

import pytest

from app.domain.appointment import Appointment, AppointmentData, AppointmentStatus
from app.domain.errors import ConflictError, ForbiddenError, InvalidDataError


def make_appointment(**overrides) -> Appointment:
    values = dict(
        patient_id=uuid.uuid4(),
        doctor_id=uuid.uuid4(),
        scheduled_at=datetime(2030, 1, 15, 10, 0, tzinfo=timezone.utc),
        reason="Dor de cabeça",
    )
    values.update(overrides)
    return Appointment.schedule(AppointmentData(**values))


def test_schedule_creates_a_scheduled_appointment():
    appointment = make_appointment()
    assert appointment.status == AppointmentStatus.SCHEDULED


def test_schedule_rejects_blank_reason():
    with pytest.raises(InvalidDataError):
        make_appointment(reason="   ")


def test_cancel_moves_scheduled_to_cancelled():
    appointment = make_appointment()
    appointment.cancel()
    assert appointment.status == AppointmentStatus.CANCELLED


def test_cancelled_appointment_cannot_be_cancelled_again():
    appointment = make_appointment()
    appointment.cancel()
    with pytest.raises(ConflictError):
        appointment.cancel()


def test_complete_requires_a_medical_record():
    appointment = make_appointment()
    with pytest.raises(ConflictError):
        appointment.complete(appointment.doctor_id, has_medical_record=False)


def test_complete_moves_scheduled_to_completed():
    appointment = make_appointment()
    appointment.complete(appointment.doctor_id, has_medical_record=True)
    assert appointment.status == AppointmentStatus.COMPLETED


def test_complete_by_another_doctor_is_forbidden():
    appointment = make_appointment()
    with pytest.raises(ForbiddenError):
        appointment.complete(uuid.uuid4(), has_medical_record=True)


def test_complete_by_a_user_without_doctor_profile_is_forbidden():
    appointment = make_appointment()
    with pytest.raises(ForbiddenError):
        appointment.complete(None, has_medical_record=True)


def test_ownership_check_comes_before_state_check():
    appointment = make_appointment()
    appointment.cancel()
    with pytest.raises(ForbiddenError):  # não é o dono: 403 vence o 409 de estado
        appointment.complete(uuid.uuid4(), has_medical_record=True)


def test_completed_appointment_cannot_be_updated_or_cancelled():
    appointment = make_appointment()
    appointment.complete(appointment.doctor_id, has_medical_record=True)
    with pytest.raises(ConflictError):
        appointment.update(datetime(2031, 1, 1, tzinfo=timezone.utc), "Novo motivo")
    with pytest.raises(ConflictError):
        appointment.cancel()


def test_update_changes_reason_time_and_doctor():
    appointment = make_appointment()
    new_doctor = uuid.uuid4()
    new_time = datetime(2031, 5, 5, 9, 30, tzinfo=timezone.utc)
    appointment.update(new_time, "Retorno", new_doctor)
    assert (appointment.reason, appointment.scheduled_at, appointment.doctor_id) == (
        "Retorno",
        new_time,
        new_doctor,
    )


def test_cancelled_appointment_does_not_accept_medical_record():
    appointment = make_appointment()
    appointment.cancel()
    with pytest.raises(ConflictError):
        appointment.ensure_accepts_medical_record()
