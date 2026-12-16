"""Implementação do UserRepository com SQLAlchemy."""

import uuid

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.domain.errors import ConflictError, NotFoundError
from app.domain.user import Role, User
from app.infrastructure.database.models import User as UserModel


def _to_entity(row: UserModel) -> User:
    return User(
        id=row.id,
        email=row.email,
        password_hash=row.password_hash,
        full_name=row.full_name,
        role=Role(row.role),
        doctor_id=row.doctor_id,
        active=row.active,
        must_change_password=row.must_change_password,
        failed_login_attempts=row.failed_login_attempts,
        locked_until=row.locked_until,
        last_login_at=row.last_login_at,
    )


def _copy_to_row(row: UserModel, user: User) -> None:
    row.email = user.email
    row.password_hash = user.password_hash
    row.full_name = user.full_name
    row.role = user.role.value
    row.doctor_id = user.doctor_id
    row.active = user.active
    row.must_change_password = user.must_change_password
    row.failed_login_attempts = user.failed_login_attempts
    row.locked_until = user.locked_until
    row.last_login_at = user.last_login_at


class SqlAlchemyUserRepository:
    def __init__(self, session: Session):
        self._session = session

    def get(self, user_id: uuid.UUID) -> User | None:
        row = self._session.get(UserModel, user_id)
        return _to_entity(row) if row is not None else None

    def find_by_email(self, email: str) -> User | None:
        row = self._session.scalar(select(UserModel).where(UserModel.email == email))
        return _to_entity(row) if row is not None else None

    def list(self, limit: int, offset: int) -> tuple[list[User], int]:
        total = self._session.scalar(select(func.count()).select_from(UserModel))
        rows = self._session.scalars(
            select(UserModel).order_by(UserModel.email, UserModel.id).limit(limit).offset(offset)
        ).all()
        return [_to_entity(r) for r in rows], total

    def add(self, user: User) -> None:
        row = UserModel(id=user.id)
        _copy_to_row(row, user)
        self._session.add(row)
        try:
            self._session.flush()
        except IntegrityError:
            self._session.rollback()
            # e-mail já cadastrado, ou profissional já vinculado a outro usuário
            raise ConflictError("User already exists or doctor already linked")

    def save(self, user: User) -> None:
        row = self._session.get(UserModel, user.id)
        if row is None:
            raise NotFoundError("User not found")
        _copy_to_row(row, user)
        self._session.flush()
