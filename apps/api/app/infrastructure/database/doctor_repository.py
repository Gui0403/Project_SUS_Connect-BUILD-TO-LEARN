"""Implementação do DoctorRepository com SQLAlchemy."""

import uuid

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.domain.doctor import Doctor
from app.domain.errors import ConflictError, NotFoundError
from app.infrastructure.database.models import Doctor as DoctorModel


def _to_entity(row: DoctorModel) -> Doctor:
    return Doctor(
        id=row.id,
        full_name=row.full_name,
        license_number=row.license_number,
        license_state=row.license_state,
        specialty=row.specialty,
        active=row.active,
    )


def _copy_to_row(row: DoctorModel, doctor: Doctor) -> None:
    row.full_name = doctor.full_name
    row.license_number = doctor.license_number
    row.license_state = doctor.license_state
    row.specialty = doctor.specialty
    row.active = doctor.active


class SqlAlchemyDoctorRepository:
    def __init__(self, session: Session):
        self._session = session

    def get(self, doctor_id: uuid.UUID) -> Doctor | None:
        row = self._session.get(DoctorModel, doctor_id)
        return _to_entity(row) if row is not None else None

    def find_by_license(self, license_number: str, license_state: str) -> Doctor | None:
        row = self._session.scalar(
            select(DoctorModel).where(
                DoctorModel.license_number == license_number,
                DoctorModel.license_state == license_state,
            )
        )
        return _to_entity(row) if row is not None else None

    def add(self, doctor: Doctor) -> None:
        row = DoctorModel(id=doctor.id)
        _copy_to_row(row, doctor)
        self._session.add(row)
        try:
            self._session.flush()
        except IntegrityError:
            self._session.rollback()
            raise ConflictError("License already registered")

    def save(self, doctor: Doctor) -> None:
        row = self._session.get(DoctorModel, doctor.id)
        if row is None:
            raise NotFoundError("Doctor not found")
        _copy_to_row(row, doctor)
        self._session.flush()

    def list(self, limit: int, offset: int) -> tuple[list[Doctor], int]:
        total = self._session.scalar(select(func.count()).select_from(DoctorModel))
        rows = self._session.scalars(
            select(DoctorModel)
            .order_by(DoctorModel.full_name, DoctorModel.id)
            .limit(limit)
            .offset(offset)
        ).all()
        return [_to_entity(r) for r in rows], total
