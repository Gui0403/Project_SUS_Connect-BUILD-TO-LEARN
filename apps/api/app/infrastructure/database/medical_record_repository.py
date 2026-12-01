"""Implementação do MedicalRecordRepository. O registro é carregado junto com seus adendos."""

import uuid

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.domain.errors import ConflictError
from app.domain.medical_record import Addendum, MedicalRecord
from app.infrastructure.database.models import MedicalRecord as MedicalRecordModel
from app.infrastructure.database.models import MedicalRecordAddendum as AddendumModel


class SqlAlchemyMedicalRecordRepository:
    def __init__(self, session: Session):
        self._session = session

    def _load(self, row: MedicalRecordModel | None) -> MedicalRecord | None:
        if row is None:
            return None
        addenda_rows = self._session.scalars(
            select(AddendumModel)
            .where(AddendumModel.medical_record_id == row.id)
            .order_by(AddendumModel.created_at, AddendumModel.id)
        ).all()
        return MedicalRecord(
            id=row.id,
            appointment_id=row.appointment_id,
            patient_id=row.patient_id,
            anamnesis=row.anamnesis,
            diagnosis=row.diagnosis,
            cid10_code=row.cid10_code,
            conduct=row.conduct,
            created_at=row.created_at,
            addenda=[
                Addendum(a.id, a.author_id, a.text, a.created_at) for a in addenda_rows
            ],
        )

    def get(self, record_id: uuid.UUID) -> MedicalRecord | None:
        return self._load(self._session.get(MedicalRecordModel, record_id))

    def get_by_appointment(self, appointment_id: uuid.UUID) -> MedicalRecord | None:
        row = self._session.scalar(
            select(MedicalRecordModel).where(
                MedicalRecordModel.appointment_id == appointment_id
            )
        )
        return self._load(row)

    def exists_for_appointment(self, appointment_id: uuid.UUID) -> bool:
        found = self._session.scalar(
            select(MedicalRecordModel.id).where(
                MedicalRecordModel.appointment_id == appointment_id
            )
        )
        return found is not None

    def add(self, record: MedicalRecord) -> None:
        row = MedicalRecordModel(
            id=record.id,
            appointment_id=record.appointment_id,
            patient_id=record.patient_id,
            anamnesis=record.anamnesis,
            diagnosis=record.diagnosis,
            cid10_code=record.cid10_code,
            conduct=record.conduct,
            created_at=record.created_at,
        )
        self._session.add(row)
        try:
            self._session.flush()
        except (
            IntegrityError
        ):  # duas requisições ao mesmo tempo: o banco garante 1 por atendimento
            self._session.rollback()
            raise ConflictError(
                "Medical record already registered for this appointment"
            )

    def add_addendum(self, record_id: uuid.UUID, addendum: Addendum) -> None:
        self._session.add(
            AddendumModel(
                id=addendum.id,
                medical_record_id=record_id,
                author_id=addendum.author_id,
                text=addendum.text,
                created_at=addendum.created_at,
            )
        )
        self._session.flush()
