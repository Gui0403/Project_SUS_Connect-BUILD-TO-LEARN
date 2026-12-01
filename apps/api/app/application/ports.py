"""Portas da camada de aplicação."""

import uuid
from datetime import timedelta
from typing import Protocol

from app.application.actor import Actor
from app.domain.audit import AuditAction, AuditLog


class UnitOfWork(Protocol):
    """Fecha (ou desfaz) a transação de um caso de uso. Quem manda confirmar é o service."""

    def commit(self) -> None: ...

    def rollback(self) -> None: ...


class FileStorage(Protocol):
    """Onde os arquivos ficam guardados (disco hoje, S3 amanhã). O domínio não sabe qual."""

    def save(self, key: str, data: bytes) -> None: ...

    def read(self, key: str) -> bytes: ...

    def delete(self, key: str) -> None: ...


class PasswordHasher(Protocol):
    def hash(self, password: str) -> str: ...

    def verify(self, password: str, password_hash: str) -> bool: ...

    def burn(self) -> None:
        """Gasta o mesmo tempo de uma verificação real (e-mail inexistente ou conta bloqueada)."""
        ...


class TokenService(Protocol):
    """Emite e lê tokens. O service não sabe se é JWT, nem qual algoritmo."""

    @property
    def refresh_token_ttl(self) -> timedelta: ...

    def create_access_token(self, user_id: uuid.UUID, role: str) -> str: ...

    def decode_access_token(self, token: str) -> uuid.UUID:
        """Devolve o id do usuário. Levanta AuthenticationError se o token for inválido ou expirado."""
        ...

    def new_refresh_token(self) -> str: ...

    def hash_refresh_token(self, token: str) -> str: ...


class AuditRecorder(Protocol):
    """Quem precisa registrar um acesso (ex.: o AuthService) depende disto, não do AuditService."""

    def record(
        self,
        *,
        actor: Actor | None,
        action: AuditAction,
        resource_type: str,
        resource_id: uuid.UUID | None = None,
        patient_id: uuid.UUID | None = None,
        ip_address: str | None = None,
    ) -> AuditLog: ...
