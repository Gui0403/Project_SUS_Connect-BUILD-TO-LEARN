"""Vacina aplicada a um paciente. Append-only: registro histórico, sem edição."""

import uuid
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone

from app.domain.errors import InvalidDataError

# Tolerância de um dia: a data de hoje depende do fuso (a clínica é UTC-04:00, o servidor roda em UTC).
_FUTURE_TOLERANCE = timedelta(days=1)


@dataclass(frozen=True)
class VaccineData:
    vaccine_name: str
    dose: str
    lot_number: str | None
    applied_at: date


@dataclass
class Vaccine:
    id: uuid.UUID
    patient_id: uuid.UUID
    vaccine_name: str
    dose: str
    lot_number: str | None
    applied_at: date
    recorded_by: uuid.UUID
    created_at: datetime

    @classmethod
    def register(
        cls,
        patient_id: uuid.UUID,
        recorded_by: uuid.UUID,
        data: VaccineData,
        today: date,
    ) -> "Vaccine":
        name, dose = data.vaccine_name.strip(), data.dose.strip()
        if not name or not dose:
            raise InvalidDataError("Vaccine name and dose are required")
        if data.applied_at > today + _FUTURE_TOLERANCE:
            raise InvalidDataError("Vaccine cannot be applied in the future")
        return cls(
            id=uuid.uuid4(),
            patient_id=patient_id,
            vaccine_name=name,
            dose=dose,
            lot_number=(data.lot_number or "").strip() or None,
            applied_at=data.applied_at,
            recorded_by=recorded_by,
            created_at=datetime.now(timezone.utc),
        )
