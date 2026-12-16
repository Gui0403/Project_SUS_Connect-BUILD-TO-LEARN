"""Implementação do PrescriptionRepository. A prescrição é carregada com seus itens, na ordem."""

import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.domain.prescription import Prescription, PrescriptionItem
from app.infrastructure.database.models import Prescription as PrescriptionModel
from app.infrastructure.database.models import PrescriptionItem as ItemModel


class SqlAlchemyPrescriptionRepository:
    def __init__(self, session: Session):
        self._session = session

    def _load_items(self, prescription_id: uuid.UUID) -> list[PrescriptionItem]:
        rows = self._session.scalars(
            select(ItemModel)
            .where(ItemModel.prescription_id == prescription_id)
            .order_by(ItemModel.position)
        ).all()
        return [
            PrescriptionItem(
                id=r.id,
                medication=r.medication,
                dosage=r.dosage,
                frequency=r.frequency,
                duration=r.duration,
                instructions=r.instructions,
            )
            for r in rows
        ]

    def _to_entity(self, row: PrescriptionModel) -> Prescription:
        return Prescription(
            id=row.id,
            appointment_id=row.appointment_id,
            patient_id=row.patient_id,
            doctor_id=row.doctor_id,
            created_at=row.created_at,
            items=self._load_items(row.id),
        )

    def add(self, prescription: Prescription) -> None:
        self._session.add(
            PrescriptionModel(
                id=prescription.id,
                appointment_id=prescription.appointment_id,
                patient_id=prescription.patient_id,
                doctor_id=prescription.doctor_id,
                created_at=prescription.created_at,
            )
        )
        for position, item in enumerate(prescription.items):
            self._session.add(
                ItemModel(
                    id=item.id,
                    prescription_id=prescription.id,
                    position=position,
                    medication=item.medication,
                    dosage=item.dosage,
                    frequency=item.frequency,
                    duration=item.duration,
                    instructions=item.instructions,
                )
            )
        self._session.flush()

    def list_by_patient(
        self, patient_id: uuid.UUID, limit: int, offset: int
    ) -> tuple[list[Prescription], int]:
        base = select(PrescriptionModel).where(PrescriptionModel.patient_id == patient_id)
        total = self._session.scalar(
            select(func.count()).select_from(base.subquery())
        ) or 0
        rows = self._session.scalars(
            base.order_by(PrescriptionModel.created_at.desc(), PrescriptionModel.id)
            .limit(limit)
            .offset(offset)
        ).all()
        return [self._to_entity(r) for r in rows], total
