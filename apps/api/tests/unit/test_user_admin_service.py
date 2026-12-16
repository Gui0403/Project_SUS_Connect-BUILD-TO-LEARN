"""Desativar usuário (UC23) e redefinir senha (UC25), com repositórios em memória."""

import uuid
from datetime import datetime, timezone

import pytest

from app.application.user_admin_service import UserAdminService
from app.domain.errors import ConflictError, InvalidDataError, NotFoundError
from app.domain.user import Role, User
from tests.unit.fakes import FakePasswordHasher, FakeUnitOfWork, InMemoryUserRepository

NOW = datetime(2030, 1, 1, 12, 0, tzinfo=timezone.utc)


class SpyRefreshTokens:
    """Só registra as revogações pedidas pelo serviço."""

    def __init__(self):
        self.revoked: list[tuple[uuid.UUID, datetime]] = []

    def revoke_all_for_user(self, user_id, now):
        self.revoked.append((user_id, now))


def make_user(email="recepcao@susconnect.local", role=Role.RECEPTIONIST) -> User:
    return User.create(
        email=email,
        password_hash="hashed::Senha-antiga-123",
        full_name="Carla Demo",
        role=role,
        doctor_id=None,
        must_change_password=False,
    )


class World:
    def __init__(self):
        self.users = InMemoryUserRepository()
        self.tokens = SpyRefreshTokens()
        self.uow = FakeUnitOfWork()
        self.service = UserAdminService(
            self.users, self.tokens, FakePasswordHasher(), self.uow, clock=lambda: NOW
        )
        self.admin = make_user("admin@susconnect.local", Role.ADMIN)
        self.target = make_user()
        self.users.add(self.admin)
        self.users.add(self.target)


def test_deactivate_marks_the_user_inactive_and_commits():
    w = World()
    w.service.deactivate(w.admin.id, w.target.id)
    assert w.users.get(w.target.id).active is False
    assert w.uow.commits == 1


def test_deactivate_revokes_the_users_refresh_tokens():
    w = World()
    w.service.deactivate(w.admin.id, w.target.id)
    assert w.tokens.revoked == [(w.target.id, NOW)]


def test_admin_cannot_deactivate_own_account():
    w = World()
    with pytest.raises(ConflictError):
        w.service.deactivate(w.admin.id, w.admin.id)
    assert w.users.get(w.admin.id).active is True
    assert w.tokens.revoked == []


def test_deactivating_twice_conflicts():
    w = World()
    w.service.deactivate(w.admin.id, w.target.id)
    with pytest.raises(ConflictError):
        w.service.deactivate(w.admin.id, w.target.id)


def test_deactivating_unknown_user_is_not_found():
    w = World()
    with pytest.raises(NotFoundError):
        w.service.deactivate(w.admin.id, uuid.uuid4())


def test_reset_password_sets_a_temporary_password_that_must_be_changed():
    w = World()
    w.service.reset_password(w.target.id, "Temporaria-123")
    user = w.users.get(w.target.id)
    assert user.password_hash == "hashed::Temporaria-123"
    assert user.must_change_password is True
    assert w.tokens.revoked == [(w.target.id, NOW)]
    assert w.uow.commits == 1


def test_reset_password_applies_the_password_policy():
    w = World()
    with pytest.raises(InvalidDataError):
        w.service.reset_password(w.target.id, "curta")
    assert w.tokens.revoked == []
    assert w.uow.commits == 0


def test_reset_password_of_a_deactivated_user_conflicts():
    w = World()
    w.service.deactivate(w.admin.id, w.target.id)
    with pytest.raises(ConflictError):
        w.service.reset_password(w.target.id, "Temporaria-123")


def test_list_users_is_paginated():
    w = World()
    found, total = w.service.list(limit=1, offset=0)
    assert total == 2 and len(found) == 1


def test_get_returns_the_user():
    w = World()
    assert w.service.get(w.target.id).id == w.target.id


def test_get_unknown_user_is_not_found():
    w = World()
    with pytest.raises(NotFoundError):
        w.service.get(uuid.uuid4())
