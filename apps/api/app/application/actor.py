"""Quem está executando o caso de uso. O service não conhece HTTP nem JWT, só este resumo."""

import uuid
from dataclasses import dataclass

from app.domain.user import Role


@dataclass(frozen=True)
class Actor:
    user_id: uuid.UUID
    doctor_id: uuid.UUID | None  # preenchido quando o usuário é um médico
    role: Role | None = None  # usado pela auditoria ("quem acessou, e com qual papel")
