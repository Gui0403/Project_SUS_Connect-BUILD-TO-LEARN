"""Exame anexado a um paciente: regras do arquivo e metadados. O arquivo em si fica no FileStorage."""

import hashlib
import re
import uuid
from dataclasses import dataclass
from datetime import date, datetime, timezone

from app.domain.errors import (
    InvalidDataError,
    PayloadTooLargeError,
    UnsupportedMediaError,
)

MAX_EXAM_BYTES = 10 * 1024 * 1024  # 10 MB

# tipo declarado -> assinatura (primeiros bytes) que o arquivo de verdade precisa ter
ALLOWED_SIGNATURES = {
    "application/pdf": b"%PDF-",
    "image/png": b"\x89PNG\r\n\x1a\n",
    "image/jpeg": b"\xff\xd8\xff",
}


def validate_exam_file(content_type: str | None, data: bytes) -> str:
    """Confere tipo declarado, tamanho e assinatura, nessa ordem. Devolve o tipo normalizado."""
    declared = (content_type or "").lower()
    if declared not in ALLOWED_SIGNATURES:
        raise UnsupportedMediaError("Unsupported file type (allowed: PDF, PNG, JPEG)")
    if len(data) > MAX_EXAM_BYTES:
        raise PayloadTooLargeError("File too large (max 10 MB)")
    if not data.startswith(ALLOWED_SIGNATURES[declared]):
        raise UnsupportedMediaError("File content does not match the declared type")
    return declared


def safe_filename(name: str | None) -> str:
    """Nome de arquivo seguro para guardar e devolver em cabeçalhos HTTP (só ASCII, sem caminho)."""
    base = (name or "").replace("\\", "/").split("/")[-1]
    cleaned = re.sub(r"[^A-Za-z0-9._ ()-]", "_", base).strip(" .")
    return cleaned[:255] or "exam"


@dataclass
class Exam:
    id: uuid.UUID
    patient_id: uuid.UUID
    appointment_id: uuid.UUID | None
    name: str
    performed_at: date
    file_name: str
    content_type: str
    size_bytes: int
    sha256: str
    storage_key: str
    uploaded_by: uuid.UUID
    created_at: datetime

    @classmethod
    def attach(
        cls,
        *,
        patient_id: uuid.UUID,
        appointment_id: uuid.UUID | None,
        name: str,
        performed_at: date,
        file_name: str | None,
        content_type: str,
        data: bytes,
        uploaded_by: uuid.UUID,
    ) -> "Exam":
        name = name.strip()
        if not name:
            raise InvalidDataError("Exam name is required")
        exam_id = uuid.uuid4()
        return cls(
            id=exam_id,
            patient_id=patient_id,
            appointment_id=appointment_id,
            name=name,
            performed_at=performed_at,
            file_name=safe_filename(file_name),
            content_type=content_type,
            size_bytes=len(data),
            sha256=hashlib.sha256(data).hexdigest(),
            storage_key=exam_id.hex,  # nome gerado por nós, nunca o do cliente
            uploaded_by=uploaded_by,
            created_at=datetime.now(timezone.utc),
        )
