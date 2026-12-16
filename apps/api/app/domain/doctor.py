"""Entidade Profissional de saúde. Python puro."""

import re
import uuid
from dataclasses import dataclass

from app.domain.errors import ConflictError, InvalidDataError


@dataclass(frozen=True)
class DoctorData:
    full_name: str
    license_number: str
    license_state: str
    specialty: str


@dataclass
class Doctor:
    id: uuid.UUID
    full_name: str
    license_number: str
    license_state: str
    specialty: str
    active: bool = True

    @classmethod
    def register(cls, data: DoctorData) -> "Doctor":
        full_name = data.full_name.strip()
        license_number = data.license_number.strip()
        license_state = data.license_state.strip().upper()
        specialty = data.specialty.strip()

        if not full_name or not license_number or not specialty:
            raise InvalidDataError(
                "Full name, license number and specialty are required"
            )
        if len(license_state) != 2 or not license_state.isalpha():
            raise InvalidDataError("License state must have 2 letters")
        if not re.fullmatch(r"[0-9]+", license_number):
            raise InvalidDataError("License number must contain only digits")

        return cls(
            id=uuid.uuid4(),
            full_name=full_name,
            license_number=license_number,
            license_state=license_state,
            specialty=specialty,
        )

    def ensure_active(self) -> None:
        if not self.active:
            raise ConflictError("Doctor is deactivated")

    def deactivate(self) -> None:
        self.active = False
