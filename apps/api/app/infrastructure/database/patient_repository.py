"""Implementação do PatientRepository com SQLAlchemy. Traduz entre entidade e linha do banco."""
import uuid
from dataclasses import asdict

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.domain.errors import ConflictError, NotFoundError
from app.domain.patient import Address, Patient, Sex
from app.domain.validators import only_digits
from app.infrastructure.database.models import Patient as PatientModel


def _to_entity(row: PatientModel) -> Patient:
    return Patient(
        id=row.id,
        full_name=row.full_name,
        cpf=row.cpf,
        cns=row.cns,
        birth_date=row.birth_date,
        sex=Sex(row.sex),
        phone=row.phone,
        email=row.email,
        address=Address(**row.address) if row.address else None,
        active=row.active,
    )


def _copy_to_row(row: PatientModel, patient: Patient) -> None:
    row.full_name = patient.full_name
    row.cpf = patient.cpf
    row.cns = patient.cns
    row.birth_date = patient.birth_date
    row.sex = patient.sex.value
    row.phone = patient.phone
    row.email = patient.email
    row.address = asdict(patient.address) if patient.address else None
    row.active = patient.active


def _like(term: str) -> str:
    escaped = term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{escaped}%"


class SqlAlchemyPatientRepository:
    def __init__(self, session: Session):
        self._session = session

    def get(self, patient_id: uuid.UUID) -> Patient | None:
        row = self._session.get(PatientModel, patient_id)
        return _to_entity(row) if row is not None else None

    def find_by_cpf(self, cpf: str) -> Patient | None:
        row = self._session.scalar(select(PatientModel).where(PatientModel.cpf == cpf))
        return _to_entity(row) if row is not None else None

    def add(self, patient: Patient) -> None:
        row = PatientModel(id=patient.id)
        _copy_to_row(row, patient)
        self._session.add(row)
        try:
            self._session.flush()
        except IntegrityError:
            self._session.rollback()
            raise ConflictError("CPF already registered")

    def save(self, patient: Patient) -> None:
        row = self._session.get(PatientModel, patient.id)
        if row is None:
            raise NotFoundError("Patient not found")
        _copy_to_row(row, patient)
        self._session.flush()

    def search(
        self, query: str | None, limit: int, offset: int, active: bool | None = None
    ) -> tuple[list[Patient], int]:
        stmt = select(PatientModel)
        if active is not None:
            stmt = stmt.where(PatientModel.active == active)
        if query and query.strip():
            term = query.strip()
            conditions = [PatientModel.full_name.ilike(_like(term), escape="\\")]
            digits = only_digits(term)
            if len(digits) == 11:
                conditions.append(PatientModel.cpf == digits)
            stmt = stmt.where(or_(*conditions))

        total = self._session.scalar(select(func.count()).select_from(stmt.subquery()))
        rows = self._session.scalars(
            stmt.order_by(PatientModel.full_name, PatientModel.id).limit(limit).offset(offset)
        ).all()
        return [_to_entity(r) for r in rows], total

    def count(self, active: bool) -> int:
        return self._session.scalar(
            select(func.count()).select_from(PatientModel).where(PatientModel.active == active)
        )
