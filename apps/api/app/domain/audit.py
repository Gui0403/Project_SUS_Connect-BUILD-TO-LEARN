"""Registro de auditoria: quem fez o quê, em qual recurso, quando e de onde. Python puro.

É um registro IMUTÁVEL: o dataclass é `frozen`, então não existe como alterar uma entrada
depois de criada (e o banco também recusa UPDATE e DELETE).
"""

import enum
import uuid
from dataclasses import dataclass
from datetime import datetime

from app.domain.errors import InvalidDataError
from app.domain.user import Role


class AuditAction(str, enum.Enum):
    READ = "READ"
    CREATE = "CREATE"
    UPDATE = "UPDATE"
    DEACTIVATE = "DEACTIVATE"
    LOGIN_SUCCESS = "LOGIN_SUCCESS"
    LOGIN_FAILED = "LOGIN_FAILED"
    LOGOUT = "LOGOUT"
    ACCESS_DENIED = "ACCESS_DENIED"


@dataclass(frozen=True)
class AuditLog:
    id: uuid.UUID
    actor_id: uuid.UUID | None  # nulo só quando o e-mail do login nem existe
    actor_role: Role | None
    action: AuditAction
    resource_type: str
    resource_id: uuid.UUID | None
    patient_id: (
        uuid.UUID | None
    )  # permite responder "quem viu os dados deste paciente?"
    occurred_at: datetime
    ip_address: str | None

    @classmethod
    def record(
        cls,
        *,
        actor_id: uuid.UUID | None,
        actor_role: Role | None,
        action: AuditAction,
        resource_type: str,
        resource_id: uuid.UUID | None,
        patient_id: uuid.UUID | None,
        occurred_at: datetime,
        ip_address: str | None,
    ) -> "AuditLog":
        resource_type = resource_type.strip()
        if not resource_type:
            raise InvalidDataError("Resource type is required")
        return cls(
            id=uuid.uuid4(),
            actor_id=actor_id,
            actor_role=actor_role,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            patient_id=patient_id,
            occurred_at=occurred_at,
            ip_address=ip_address,
        )
