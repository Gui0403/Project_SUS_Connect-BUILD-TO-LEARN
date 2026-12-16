"""Prescrição emitida num atendimento agendado. Append-only: nova prescrição, nunca edição."""

import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone

from app.domain.appointment import Appointment
from app.domain.errors import InvalidDataError

MAX_ITEMS = 20


@dataclass(frozen=True)
class PrescriptionItemData:
    medication: str
    dosage: str
    frequency: str
    duration: str
    instructions: str | None


@dataclass
class PrescriptionItem:
    id: uuid.UUID
    medication: str
    dosage: str
    frequency: str
    duration: str
    instructions: str | None


@dataclass
class Prescription:
    id: uuid.UUID
    appointment_id: uuid.UUID
    patient_id: uuid.UUID
    doctor_id: uuid.UUID
    created_at: datetime
    items: list[PrescriptionItem] = field(default_factory=list)

    @classmethod
    def issue(
        cls, appointment: Appointment, data: list[PrescriptionItemData]
    ) -> "Prescription":
        if not 1 <= len(data) <= MAX_ITEMS:
            raise InvalidDataError(f"A prescription needs 1 to {MAX_ITEMS} items")
        items = []
        for item in data:
            medication, dosage = item.medication.strip(), item.dosage.strip()
            frequency, duration = item.frequency.strip(), item.duration.strip()
            if not (medication and dosage and frequency and duration):
                raise InvalidDataError(
                    "Medication, dosage, frequency and duration are required"
                )
            items.append(
                PrescriptionItem(
                    id=uuid.uuid4(),
                    medication=medication,
                    dosage=dosage,
                    frequency=frequency,
                    duration=duration,
                    instructions=(item.instructions or "").strip() or None,
                )
            )
        return cls(
            id=uuid.uuid4(),
            appointment_id=appointment.id,
            patient_id=appointment.patient_id,
            doctor_id=appointment.doctor_id,
            created_at=datetime.now(timezone.utc),
            items=items,
        )
