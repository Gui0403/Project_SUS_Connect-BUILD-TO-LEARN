"""Casos de uso de autenticação (UC18 a UC21, UC24)."""

import uuid
from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime

from app.application.actor import Actor
from app.application.clock import utcnow
from app.application.ports import (
    AuditRecorder,
    PasswordHasher,
    TokenService,
    UnitOfWork,
)
from app.domain.audit import AuditAction
from app.domain.errors import AuthenticationError, InvalidCurrentPasswordError
from app.domain.refresh_token import RefreshToken
from app.domain.repositories import RefreshTokenRepository, UserRepository
from app.domain.user import User, normalize_email, validate_password


@dataclass(frozen=True)
class TokenPair:
    access_token: str
    refresh_token: str


def _invalid_credentials() -> AuthenticationError:
    # Mesma mensagem para e-mail inexistente, senha errada e conta bloqueada.
    return AuthenticationError("Invalid credentials")


class AuthService:
    def __init__(
        self,
        users: UserRepository,
        refresh_tokens: RefreshTokenRepository,
        hasher: PasswordHasher,
        tokens: TokenService,
        uow: UnitOfWork,
        clock: Callable[[], datetime] = utcnow,
        audit: AuditRecorder | None = None,
    ):
        self._users = users
        self._refresh_tokens = refresh_tokens
        self._hasher = hasher
        self._tokens = tokens
        self._uow = uow
        self._clock = clock
        self._audit = audit

    def _audit_auth(
        self, user: User | None, action: AuditAction, ip_address: str | None
    ) -> None:
        if self._audit is None:
            return
        actor = (
            Actor(user_id=user.id, doctor_id=user.doctor_id, role=user.role)
            if user
            else None
        )
        self._audit.record(
            actor=actor, action=action, resource_type="Auth", ip_address=ip_address
        )

    # ------------------------------------------------------------ emissão de tokens
    def _issue(
        self, user: User, family_id: uuid.UUID
    ) -> tuple[TokenPair, RefreshToken]:
        plain = self._tokens.new_refresh_token()
        row = RefreshToken(
            id=uuid.uuid4(),
            user_id=user.id,
            token_hash=self._tokens.hash_refresh_token(plain),
            family_id=family_id,
            expires_at=self._clock() + self._tokens.refresh_token_ttl,
        )
        self._refresh_tokens.add(row)
        access = self._tokens.create_access_token(user.id, user.role.value)
        return TokenPair(access_token=access, refresh_token=plain), row

    # ------------------------------------------------------------ casos de uso
    def login(
        self, email: str, password: str, ip_address: str | None = None
    ) -> TokenPair:
        now = self._clock()
        user = self._users.find_by_email(normalize_email(email))

        if user is None or user.is_locked(now):
            self._hasher.burn()
            self._audit_auth(user, AuditAction.LOGIN_FAILED, ip_address)
            raise _invalid_credentials()

        if not user.active or not self._hasher.verify(password, user.password_hash):
            user.register_failed_login(now)
            self._users.save(user)
            self._uow.commit()  # a falha precisa ser gravada, mesmo que a resposta seja um erro
            self._audit_auth(user, AuditAction.LOGIN_FAILED, ip_address)
            raise _invalid_credentials()

        user.register_successful_login(now)
        pair, _ = self._issue(user, family_id=uuid.uuid4())
        self._users.save(user)
        self._uow.commit()
        self._audit_auth(user, AuditAction.LOGIN_SUCCESS, ip_address)
        return pair

    def refresh(self, refresh_token: str) -> TokenPair:
        now = self._clock()
        row = self._refresh_tokens.find_by_hash(
            self._tokens.hash_refresh_token(refresh_token)
        )
        if row is None:
            raise _invalid_credentials()

        if row.is_revoked():
            # Token já usado sendo reapresentado: sinal de roubo. Revoga a família inteira.
            self._refresh_tokens.revoke_family(row.family_id, now)
            self._uow.commit()
            raise _invalid_credentials()

        if row.is_expired(now):
            raise _invalid_credentials()

        user = self._users.get(row.user_id)
        if user is None or not user.active:
            raise _invalid_credentials()

        pair, new_row = self._issue(user, family_id=row.family_id)
        row.rotate(new_row.id, now)
        self._refresh_tokens.save(row)
        self._uow.commit()
        return pair

    def logout(
        self, user_id: uuid.UUID, refresh_token: str, ip_address: str | None = None
    ) -> None:
        row = self._refresh_tokens.find_by_hash(
            self._tokens.hash_refresh_token(refresh_token)
        )
        if row is not None and row.user_id == user_id:
            self._refresh_tokens.revoke_family(row.family_id, self._clock())
            self._uow.commit()
        self._audit_auth(self._users.get(user_id), AuditAction.LOGOUT, ip_address)

    def authenticate(self, access_token: str) -> User:
        """Transforma um token de acesso no usuário dono dele."""
        user_id = self._tokens.decode_access_token(access_token)
        user = self._users.get(user_id)
        if user is None or not user.active:
            raise AuthenticationError("Not authenticated")
        return user

    def change_password(
        self, user_id: uuid.UUID, current_password: str, new_password: str
    ) -> None:
        user = self._users.get(user_id)
        if user is None:
            raise AuthenticationError("Not authenticated")
        if not self._hasher.verify(current_password, user.password_hash):
            raise InvalidCurrentPasswordError("Invalid current password")
        validate_password(new_password, user.email)

        user.change_password(self._hasher.hash(new_password))
        self._users.save(user)
        self._refresh_tokens.revoke_all_for_user(user.id, self._clock())
        self._uow.commit()
