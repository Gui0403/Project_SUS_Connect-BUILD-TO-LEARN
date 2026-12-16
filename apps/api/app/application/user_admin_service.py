"""Casos de uso de administração de usuários: desativar (UC23) e redefinir senha (UC25).

Só o ADMIN usa. O papel é checado na borda (api). Desativar e redefinir senha revogam os refresh tokens.
"""

import uuid
from collections.abc import Callable
from datetime import datetime

from app.application.clock import utcnow
from app.application.ports import PasswordHasher, UnitOfWork
from app.domain.errors import ConflictError, NotFoundError
from app.domain.repositories import RefreshTokenRepository, UserRepository
from app.domain.user import User, validate_password


class UserAdminService:
    def __init__(
        self,
        users: UserRepository,
        refresh_tokens: RefreshTokenRepository,
        hasher: PasswordHasher,
        uow: UnitOfWork,
        clock: Callable[[], datetime] = utcnow,
    ):
        self._users = users
        self._refresh_tokens = refresh_tokens
        self._hasher = hasher
        self._uow = uow
        self._clock = clock

    def list(self, limit: int, offset: int) -> tuple[list[User], int]:
        return self._users.list(limit, offset)

    def get(self, user_id: uuid.UUID) -> User:
        user = self._users.get(user_id)
        if user is None:
            raise NotFoundError("User not found")
        return user

    def deactivate(self, actor_id: uuid.UUID, user_id: uuid.UUID) -> User:
        if actor_id == user_id:
            raise ConflictError("Cannot deactivate your own account")
        user = self.get(user_id)
        user.deactivate()
        self._users.save(user)
        self._refresh_tokens.revoke_all_for_user(user.id, self._clock())
        self._uow.commit()
        return user

    def reset_password(self, user_id: uuid.UUID, password: str) -> None:
        user = self.get(user_id)
        if not user.active:
            raise ConflictError("User is deactivated")
        validate_password(password, user.email)  # 422 antes do hash caro e de qualquer escrita
        user.reset_password(self._hasher.hash(password))
        self._users.save(user)
        self._refresh_tokens.revoke_all_for_user(user.id, self._clock())
        self._uow.commit()
