"""Casos de uso de profissionais (UC06)."""

import uuid

from app.application.ports import UnitOfWork
from app.domain.doctor import Doctor, DoctorData
from app.domain.errors import ConflictError, NotFoundError
from app.domain.repositories import DoctorRepository


class DoctorService:
    def __init__(self, doctors: DoctorRepository, uow: UnitOfWork):
        self._doctors = doctors
        self._uow = uow

    def register(self, data: DoctorData) -> Doctor:
        doctor = Doctor.register(data)
        if (
            self._doctors.find_by_license(doctor.license_number, doctor.license_state)
            is not None
        ):
            raise ConflictError("License already registered")
        self._doctors.add(doctor)
        self._uow.commit()
        return doctor

    def get(self, doctor_id: uuid.UUID) -> Doctor:
        doctor = self._doctors.get(doctor_id)
        if doctor is None:
            raise NotFoundError("Doctor not found")
        return doctor

    def list(self, limit: int, offset: int) -> tuple[list[Doctor], int]:
        return self._doctors.list(limit, offset)

    def deactivate(self, doctor_id: uuid.UUID) -> None:
        doctor = self.get(doctor_id)
        doctor.deactivate()
        self._doctors.save(doctor)
        self._uow.commit()
