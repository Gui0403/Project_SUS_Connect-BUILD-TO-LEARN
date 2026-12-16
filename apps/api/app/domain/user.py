"""Usuário do sistema, papéis, política de senha e bloqueio por tentativas. Python puro."""

import enum
import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta

from app.domain.errors import ConflictError, InvalidDataError

MIN_PASSWORD_LENGTH = 10
MAX_PASSWORD_LENGTH = 128
MAX_FAILED_LOGINS = 5
LOCKOUT_DURATION = timedelta(minutes=15)


class Role(str, enum.Enum):
    ADMIN = "ADMIN"
    DOCTOR = "DOCTOR"
    RECEPTIONIST = "RECEPTIONIST"


def normalize_email(email: str) -> str:
    return email.strip().lower()


def validate_password(password: str, email: str) -> None:
    """Política de senha: mínimo de 10 caracteres e diferente do e-mail."""
    if len(password) < MIN_PASSWORD_LENGTH:
        raise InvalidDataError(
            f"Password must have at least {MIN_PASSWORD_LENGTH} characters"
        )
    if len(password) > MAX_PASSWORD_LENGTH:
        raise InvalidDataError(
            f"Password must have at most {MAX_PASSWORD_LENGTH} characters"
        )
    if password.lower() == normalize_email(email):
        raise InvalidDataError("Password must differ from email")


def ensure_role_link(role: Role, doctor_id: uuid.UUID | None) -> None:
    """Usuário DOCTOR precisa estar ligado a um profissional; os demais não podem estar."""
    if role == Role.DOCTOR and doctor_id is None:
        raise InvalidDataError("doctor_id is required for DOCTOR users")
    if role != Role.DOCTOR and doctor_id is not None:
        raise InvalidDataError("doctor_id is only allowed for DOCTOR users")


@dataclass(frozen=True)
class UserData:
    email: str
    password: str
    full_name: str
    role: Role
    doctor_id: uuid.UUID | None = None
    must_change_password: bool = True


@dataclass
class User:
    id: uuid.UUID
    email: str
    password_hash: str
    full_name: str
    role: Role
    doctor_id: uuid.UUID | None
    active: bool = True
    must_change_password: bool = False
    failed_login_attempts: int = 0
    locked_until: datetime | None = None
    last_login_at: datetime | None = None

    @classmethod
    def create(
        cls,
        *,
        email: str,
        password_hash: str,
        full_name: str,
        role: Role,
        doctor_id: uuid.UUID | None,
        must_change_password: bool,
    ) -> "User":
        full_name = full_name.strip()
        if not full_name:
            raise InvalidDataError("Full name is required")
        ensure_role_link(role, doctor_id)
        return cls(
            id=uuid.uuid4(),
            email=normalize_email(email),
            password_hash=password_hash,
            full_name=full_name,
            role=role,
            doctor_id=doctor_id,
            must_change_password=must_change_password,
        )

    # ------------------------------------------------------------ bloqueio por tentativas
    def is_locked(self, now: datetime) -> bool:
        return self.locked_until is not None and self.locked_until > now

    def register_failed_login(self, now: datetime) -> None:
        self.failed_login_attempts += 1
        if self.failed_login_attempts >= MAX_FAILED_LOGINS:
            self.locked_until = now + LOCKOUT_DURATION
            self.failed_login_attempts = 0

    def register_successful_login(self, now: datetime) -> None:
        self.failed_login_attempts = 0
        self.locked_until = None
        self.last_login_at = now

    def deactivate(self) -> None:
        if not self.active:
            raise ConflictError("User is already deactivated")
        self.active = False

    def reset_password(self, new_password_hash: str) -> None:
        # Senha temporária definida pelo ADMIN: a pessoa precisa trocá-la no próximo acesso.
        self.password_hash = new_password_hash
        self.must_change_password = True

    def change_password(self, new_password_hash: str) -> None:
        self.password_hash = new_password_hash
        self.must_change_password = False
