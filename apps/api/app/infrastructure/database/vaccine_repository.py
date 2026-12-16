"""Implementação do VaccineRepository."""

import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.domain.vaccine import Vaccine
from app.infrastructure.database.models import Vaccine as VaccineModel


def _to_entity(row: VaccineModel) -> Vaccine:
    return Vaccine(
        id=row.id,
        patient_id=row.patient_id,
        vaccine_name=row.vaccine_name,
        dose=row.dose,
        lot_number=row.lot_number,
        applied_at=row.applied_at,
        recorded_by=row.recorded_by,
        created_at=row.created_at,
    )


class SqlAlchemyVaccineRepository:
    def __init__(self, session: Session):
        self._session = session

    def add(self, vaccine: Vaccine) -> None:
        self._session.add(
            VaccineModel(
                id=vaccine.id,
                patient_id=vaccine.patient_id,
                vaccine_name=vaccine.vaccine_name,
                dose=vaccine.dose,
                lot_number=vaccine.lot_number,
                applied_at=vaccine.applied_at,
                recorded_by=vaccine.recorded_by,
                created_at=vaccine.created_at,
            )
        )
        self._session.flush()

    def list_by_patient(
        self, patient_id: uuid.UUID, limit: int, offset: int
    ) -> tuple[list[Vaccine], int]:
        base = select(VaccineModel).where(VaccineModel.patient_id == patient_id)
        total = self._session.scalar(
            select(func.count()).select_from(base.subquery())
        ) or 0
        rows = self._session.scalars(
            base.order_by(VaccineModel.applied_at.desc(), VaccineModel.id)
            .limit(limit)
            .offset(offset)
        ).all()
        return [_to_entity(r) for r in rows], total
