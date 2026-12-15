"""Caso de uso do painel: contagens agregadas (pacientes e atendimentos).

Não lê dados clínicos individuais e, por isso, não gera registro de leitura na auditoria.
"""

from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime

from app.application.clock import utcnow
from app.domain.appointment import AppointmentStatus
from app.domain.repositories import AppointmentRepository, PatientRepository


@dataclass(frozen=True)
class DashboardSummary:
    patients_active: int
    patients_inactive: int
    appointments_scheduled: int
    appointments_completed: int
    appointments_cancelled: int
    appointments_upcoming: int


class DashboardService:
    def __init__(
        self,
        patients: PatientRepository,
        appointments: AppointmentRepository,
        clock: Callable[[], datetime] = utcnow,
    ):
        self._patients = patients
        self._appointments = appointments
        self._clock = clock

    def summary(self) -> DashboardSummary:
        by_status = self._appointments.count_by_status()
        return DashboardSummary(
            patients_active=self._patients.count(active=True),
            patients_inactive=self._patients.count(active=False),
            appointments_scheduled=by_status[AppointmentStatus.SCHEDULED],
            appointments_completed=by_status[AppointmentStatus.COMPLETED],
            appointments_cancelled=by_status[AppointmentStatus.CANCELLED],
            appointments_upcoming=self._appointments.count_upcoming(self._clock()),
        )
