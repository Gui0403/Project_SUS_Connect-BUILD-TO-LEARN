"""Atendimento e sua máquina de estados: SCHEDULED -> COMPLETED ou CANCELLED. Python puro."""

import enum
import uuid
from dataclasses import dataclass
from datetime import datetime

from app.domain.errors import ConflictError, ForbiddenError, InvalidDataError


class AppointmentStatus(str, enum.Enum):
    SCHEDULED = "SCHEDULED"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


@dataclass(frozen=True)
class AppointmentData:
    patient_id: uuid.UUID
    doctor_id: uuid.UUID
    scheduled_at: datetime
    reason: str


def _clean_reason(reason: str) -> str:
    reason = reason.strip()
    if not reason:
        raise InvalidDataError("Reason is required")
    return reason


@dataclass
class Appointment:
    id: uuid.UUID
    patient_id: uuid.UUID
    doctor_id: uuid.UUID
    scheduled_at: datetime
    reason: str
    status: AppointmentStatus = AppointmentStatus.SCHEDULED

    @classmethod
    def schedule(cls, data: AppointmentData) -> "Appointment":
        return cls(
            id=uuid.uuid4(),
            patient_id=data.patient_id,
            doctor_id=data.doctor_id,
            scheduled_at=data.scheduled_at,
            reason=_clean_reason(data.reason),
        )

    # ------------------------------------------------------------ regras de dono e de estado
    def ensure_owned_by(self, doctor_id: uuid.UUID | None) -> None:
        """Só o médico do atendimento pode registrar prontuário, adendo ou concluir."""
        if doctor_id is None or doctor_id != self.doctor_id:
            raise ForbiddenError("Not your appointment")

    def ensure_can_be_updated(self) -> None:
        if self.status != AppointmentStatus.SCHEDULED:
            raise ConflictError("Only scheduled appointments can be updated")

    def ensure_accepts_medical_record(self) -> None:
        if self.status != AppointmentStatus.SCHEDULED:
            raise ConflictError("Medical record requires a scheduled appointment")

    def ensure_accepts_prescription(self) -> None:
        if self.status != AppointmentStatus.SCHEDULED:
            raise ConflictError("Prescription requires a scheduled appointment")

    # ------------------------------------------------------------ transições
    def update(
        self, scheduled_at: datetime, reason: str, doctor_id: uuid.UUID | None = None
    ) -> None:
        self.ensure_can_be_updated()
        self.reason = _clean_reason(reason)
        self.scheduled_at = scheduled_at
        if doctor_id is not None:
            self.doctor_id = doctor_id

    def cancel(self) -> None:
        if self.status != AppointmentStatus.SCHEDULED:
            raise ConflictError("Only scheduled appointments can be cancelled")
        self.status = AppointmentStatus.CANCELLED

    def complete(
        self, actor_doctor_id: uuid.UUID | None, has_medical_record: bool
    ) -> None:
        self.ensure_owned_by(actor_doctor_id)
        if self.status != AppointmentStatus.SCHEDULED:
            raise ConflictError("Only scheduled appointments can be completed")
        if not has_medical_record:
            raise ConflictError(
                "A medical record is required to complete the appointment"
            )
        self.status = AppointmentStatus.COMPLETED
