"""Caso de uso do painel testado com repositórios em memória."""

import uuid
from datetime import date, datetime, timedelta

from app.application.dashboard_service import DashboardService
from app.domain.appointment import Appointment, AppointmentStatus
from app.domain.patient import Patient, Sex
from tests.unit.fakes import FakeClock, InMemoryAppointmentRepository, InMemoryPatientRepository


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


def make_appointment(scheduled_at, status=AppointmentStatus.SCHEDULED) -> Appointment:
    return Appointment(
        id=uuid.uuid4(),
        patient_id=uuid.uuid4(),
        doctor_id=uuid.uuid4(),
        scheduled_at=scheduled_at,
        reason="Consulta",
        status=status,
    )


def make_service(clock):
    patients, appointments = InMemoryPatientRepository(), InMemoryAppointmentRepository()
    return DashboardService(patients, appointments, clock=clock), patients, appointments


def test_empty_database_returns_all_zeros():
    service, _, _ = make_service(FakeClock())
    s = service.summary()
    assert (s.patients_active, s.patients_inactive) == (0, 0)
    assert (s.appointments_scheduled, s.appointments_completed, s.appointments_cancelled, s.appointments_upcoming) == (0, 0, 0, 0)


def test_counts_active_and_inactive_patients_separately():
    service, patients, _ = make_service(FakeClock())
    patients.add(make_patient(active=True))
    patients.add(make_patient(active=True))
    patients.add(make_patient(active=False))
    s = service.summary()
    assert (s.patients_active, s.patients_inactive) == (2, 1)


def test_counts_appointments_by_status():
    clock = FakeClock()
    service, _, appointments = make_service(clock)
    future = clock.now + timedelta(days=1)
    appointments.add(make_appointment(future, AppointmentStatus.SCHEDULED))
    appointments.add(make_appointment(future, AppointmentStatus.COMPLETED))
    appointments.add(make_appointment(future, AppointmentStatus.CANCELLED))
    appointments.add(make_appointment(future, AppointmentStatus.CANCELLED))
    s = service.summary()
    assert (s.appointments_scheduled, s.appointments_completed, s.appointments_cancelled) == (1, 1, 2)


def test_upcoming_counts_only_scheduled_appointments_in_the_future():
    clock = FakeClock()
    service, _, appointments = make_service(clock)
    appointments.add(make_appointment(clock.now + timedelta(hours=1)))  # futuro e agendado: conta
    appointments.add(make_appointment(clock.now - timedelta(hours=1)))  # agendado no passado: não conta
    appointments.add(make_appointment(clock.now + timedelta(hours=2), AppointmentStatus.CANCELLED))  # cancelado: não conta
    assert service.summary().appointments_upcoming == 1


def test_upcoming_uses_the_injected_clock():
    clock = FakeClock()
    service, _, appointments = make_service(clock)
    appointments.add(make_appointment(clock.now + timedelta(hours=1)))
    assert service.summary().appointments_upcoming == 1
    clock.advance(hours=2)  # o horário passou
    assert service.summary().appointments_upcoming == 0
