"""Registro de prontuário de UM atendimento. Append-only: correções entram como adendos."""

import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone

from app.domain.appointment import Appointment
from app.domain.errors import InvalidDataError


@dataclass(frozen=True)
class MedicalRecordData:
    anamnesis: str
    diagnosis: str
    cid10_code: str | None
    conduct: str


@dataclass
class Addendum:
    id: uuid.UUID
    author_id: uuid.UUID
    text: str
    created_at: datetime


@dataclass
class MedicalRecord:
    id: uuid.UUID
    appointment_id: uuid.UUID
    patient_id: uuid.UUID
    anamnesis: str
    diagnosis: str
    cid10_code: str | None
    conduct: str
    created_at: datetime
    addenda: list[Addendum] = field(default_factory=list)

    @classmethod
    def register(
        cls, appointment: Appointment, data: MedicalRecordData
    ) -> "MedicalRecord":
        anamnesis, diagnosis, conduct = (
            data.anamnesis.strip(),
            data.diagnosis.strip(),
            data.conduct.strip(),
        )
        if not anamnesis or not diagnosis or not conduct:
            raise InvalidDataError("Anamnesis, diagnosis and conduct are required")
        return cls(
            id=uuid.uuid4(),
            appointment_id=appointment.id,
            patient_id=appointment.patient_id,
            anamnesis=anamnesis,
            diagnosis=diagnosis,
            cid10_code=(data.cid10_code or "").strip() or None,
            conduct=conduct,
            created_at=datetime.now(timezone.utc),
        )

    def add_addendum(self, author_id: uuid.UUID, text: str) -> Addendum:
        """Não existe 'editar': a única forma de corrigir é acrescentar um adendo."""
        text = text.strip()
        if not text:
            raise InvalidDataError("Addendum text is required")
        addendum = Addendum(
            id=uuid.uuid4(),
            author_id=author_id,
            text=text,
            created_at=datetime.now(timezone.utc),
        )
        self.addenda.append(addendum)
        return addendum
