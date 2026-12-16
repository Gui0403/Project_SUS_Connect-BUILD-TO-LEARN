"""Casos de uso de vacinas: registrar e listar. Não há edição (o registro é histórico)."""

import uuid
from collections.abc import Callable
from datetime import datetime

from app.application.actor import Actor
from app.application.clock import utcnow
from app.application.ports import UnitOfWork
from app.domain.errors import NotFoundError
from app.domain.repositories import PatientRepository, VaccineRepository
from app.domain.vaccine import Vaccine, VaccineData


class VaccineService:
    def __init__(
        self,
        vaccines: VaccineRepository,
        patients: PatientRepository,
        uow: UnitOfWork,
        clock: Callable[[], datetime] = utcnow,
    ):
        self._vaccines = vaccines
        self._patients = patients
        self._uow = uow
        self._clock = clock

    def register(
        self, actor: Actor, patient_id: uuid.UUID, data: VaccineData
    ) -> Vaccine:
        patient = self._patients.get(patient_id)
        if patient is None:
            raise NotFoundError("Patient not found")
        patient.ensure_activate()
        vaccine = Vaccine.register(
            patient.id, actor.user_id, data, today=self._clock().date()
        )
        self._vaccines.add(vaccine)
        self._uow.commit()
        return vaccine

    def list_for_patient(
        self, patient_id: uuid.UUID, limit: int, offset: int
    ) -> tuple[list[Vaccine], int]:
        return self._vaccines.list_by_patient(patient_id, limit, offset)
