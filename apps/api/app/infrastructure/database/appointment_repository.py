"""Implementação do AppointmentRepository com SQLAlchemy."""

import uuid
from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.domain.appointment import Appointment, AppointmentStatus
from app.domain.errors import NotFoundError
from app.infrastructure.database.models import Appointment as AppointmentModel


def _to_entity(row: AppointmentModel) -> Appointment:
    return Appointment(
        id=row.id,
        patient_id=row.patient_id,
        doctor_id=row.doctor_id,
        scheduled_at=row.scheduled_at,
        reason=row.reason,
        status=AppointmentStatus(row.status),
    )


def _copy_to_row(row: AppointmentModel, appointment: Appointment) -> None:
    row.patient_id = appointment.patient_id
    row.doctor_id = appointment.doctor_id
    row.scheduled_at = appointment.scheduled_at
    row.reason = appointment.reason
    row.status = appointment.status.value


class SqlAlchemyAppointmentRepository:
    def __init__(self, session: Session):
        self._session = session

    def get(self, appointment_id: uuid.UUID) -> Appointment | None:
        row = self._session.get(AppointmentModel, appointment_id)
        return _to_entity(row) if row is not None else None

    def add(self, appointment: Appointment) -> None:
        row = AppointmentModel(id=appointment.id)
        _copy_to_row(row, appointment)
        self._session.add(row)
        self._session.flush()

    def save(self, appointment: Appointment) -> None:
        row = self._session.get(AppointmentModel, appointment.id)
        if row is None:
            raise NotFoundError("Appointment not found")
        _copy_to_row(row, appointment)
        self._session.flush()

    def list(
        self,
        patient_id: uuid.UUID | None,
        doctor_id: uuid.UUID | None,
        status: AppointmentStatus | None,
        limit: int,
        offset: int,
        scheduled_from: datetime | None = None,
    ) -> tuple[list[Appointment], int]:
        stmt = select(AppointmentModel)
        if patient_id is not None:
            stmt = stmt.where(AppointmentModel.patient_id == patient_id)
        if doctor_id is not None:
            stmt = stmt.where(AppointmentModel.doctor_id == doctor_id)
        if status is not None:
            stmt = stmt.where(AppointmentModel.status == status.value)
        if scheduled_from is not None:
            stmt = stmt.where(AppointmentModel.scheduled_at >= scheduled_from)

        total = self._session.scalar(select(func.count()).select_from(stmt.subquery()))
        rows = self._session.scalars(
            stmt.order_by(AppointmentModel.scheduled_at, AppointmentModel.id)
            .limit(limit)
            .offset(offset)
        ).all()
        return [_to_entity(r) for r in rows], total

    def count_by_status(self) -> dict[AppointmentStatus, int]:
        rows = self._session.execute(
            select(AppointmentModel.status, func.count()).group_by(AppointmentModel.status)
        ).all()
        counts = {status: 0 for status in AppointmentStatus}  # zera os que não existem no banco
        for status, total in rows:
            counts[AppointmentStatus(status)] = total
        return counts

    def count_upcoming(self, now: datetime) -> int:
        return self._session.scalar(
            select(func.count())
            .select_from(AppointmentModel)
            .where(
                AppointmentModel.status == AppointmentStatus.SCHEDULED.value,
                AppointmentModel.scheduled_at >= now,
            )
        )
