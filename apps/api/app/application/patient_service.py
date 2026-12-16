"""Casos de uso de pacientes (UC01 a UC05). Orquestram o domínio e os repositórios."""

import uuid

from app.application.ports import UnitOfWork
from app.domain.errors import ConflictError, NotFoundError
from app.domain.patient import Patient, PatientData
from app.domain.repositories import PatientRepository


class PatientService:
    def __init__(self, patients: PatientRepository, uow: UnitOfWork):
        self._patients = patients
        self._uow = uow

    def register(self, data: PatientData) -> Patient:
        patient = Patient.register(data)  # o domínio valida e normaliza
        # O CPF continua reservado mesmo se o paciente estiver desativado.
        if self._patients.find_by_cpf(patient.cpf) is not None:
            raise ConflictError("CPF already registered")
        self._patients.add(patient)
        self._uow.commit()
        return patient

    def get(self, patient_id: uuid.UUID) -> Patient:
        patient = self._patients.get(patient_id)
        if patient is None:
            raise NotFoundError("Patient not found")
        return patient

    def search(
        self,
        query: str | None,
        limit: int,
        offset: int,
        active: bool | None = None,
    ) -> tuple[list[Patient], int]:
        return self._patients.search(query, limit, offset, active=active)

    def update(self, patient_id: uuid.UUID, data: PatientData) -> Patient:
        patient = self.get(patient_id)
        patient.update(data)
        self._patients.save(patient)
        self._uow.commit()
        return patient

    def deactivate(self, patient_id: uuid.UUID) -> None:
        patient = self.get(patient_id)
        patient.deactivate()
        self._patients.save(patient)
        self._uow.commit()

    def reactivate(self, patient_id: uuid.UUID) -> Patient:
        patient = self.get(patient_id)
        patient.reactivate()
        self._patients.save(patient)
        self._uow.commit()
        return patient
