"""Refresh token (só o hash fica guardado) e suas regras de rotação. Python puro."""

import uuid
from dataclasses import dataclass
from datetime import datetime


@dataclass
class RefreshToken:
    id: uuid.UUID
    user_id: uuid.UUID
    token_hash: str
    family_id: uuid.UUID  # agrupa a cadeia de rotações de um mesmo login
    expires_at: datetime
    revoked_at: datetime | None = None
    replaced_by_id: uuid.UUID | None = None

    def is_revoked(self) -> bool:
        return self.revoked_at is not None

    def is_expired(self, now: datetime) -> bool:
        return self.expires_at <= now

    def rotate(self, replaced_by_id: uuid.UUID, now: datetime) -> None:
        """Consome este token: ele não vale mais, e aponta para o que o substituiu."""
        self.revoked_at = now
        self.replaced_by_id = replaced_by_id
