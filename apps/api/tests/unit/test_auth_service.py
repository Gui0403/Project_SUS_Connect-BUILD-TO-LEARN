"""Autenticação testada sem banco, sem Argon2 e sem JWT: tudo falso, relógio controlável."""

import uuid

import pytest

from app.application.auth_service import AuthService
from app.domain.errors import (
    AuthenticationError,
    InvalidCurrentPasswordError,
    InvalidDataError,
)
from app.domain.user import MAX_FAILED_LOGINS, Role, User
from tests.unit.fakes import (
    FakeClock,
    FakePasswordHasher,
    FakeTokenService,
    FakeUnitOfWork,
    InMemoryRefreshTokenRepository,
    InMemoryUserRepository,
)

PASSWORD = "Str0ng-Test-Pass!"


class World:
    def __init__(self):
        self.users = InMemoryUserRepository()
        self.refresh_tokens = InMemoryRefreshTokenRepository()
        self.hasher = FakePasswordHasher()
        self.tokens = FakeTokenService()
        self.uow = FakeUnitOfWork()
        self.clock = FakeClock()
        self.service = AuthService(
            self.users,
            self.refresh_tokens,
            self.hasher,
            self.tokens,
            self.uow,
            self.clock,
        )
        self.user = User.create(
            email="maria@test.local",
            password_hash=self.hasher.hash(PASSWORD),
            full_name="Maria",
            role=Role.RECEPTIONIST,
            doctor_id=None,
            must_change_password=False,
        )
        self.users.add(self.user)

    def login(self, password=PASSWORD):
        return self.service.login("maria@test.local", password)


# ------------------------------------------------------------------ login
def test_login_returns_tokens_and_records_the_login():
    w = World()
    pair = w.login()
    assert pair.access_token and pair.refresh_token
    assert w.user.last_login_at == w.clock.now
    assert w.uow.commits == 1


def test_login_normalizes_the_email():
    w = World()
    assert w.service.login("  MARIA@Test.Local ", PASSWORD).access_token


def test_login_with_unknown_email_is_a_generic_failure_and_burns_time():
    w = World()
    with pytest.raises(AuthenticationError) as error:
        w.service.login("ninguem@test.local", PASSWORD)
    assert error.value.message == "Invalid credentials"
    assert w.hasher.burns == 1


def test_wrong_password_uses_the_same_message_as_unknown_email():
    w = World()
    with pytest.raises(AuthenticationError) as error:
        w.login("senha-errada-123")
    assert error.value.message == "Invalid credentials"


def test_failed_login_is_recorded_even_though_it_raises():
    w = World()
    with pytest.raises(AuthenticationError):
        w.login("senha-errada-123")
    assert w.user.failed_login_attempts == 1
    assert w.uow.commits == 1


def test_account_is_locked_after_five_failures_even_with_the_right_password():
    w = World()
    for _ in range(MAX_FAILED_LOGINS):
        with pytest.raises(AuthenticationError):
            w.login("senha-errada-123")
    with pytest.raises(AuthenticationError) as error:
        w.login(PASSWORD)  # senha certa, mas a conta está bloqueada
    assert error.value.message == "Invalid credentials"  # não revela que está bloqueada


def test_lock_is_lifted_after_fifteen_minutes():
    w = World()
    for _ in range(MAX_FAILED_LOGINS):
        with pytest.raises(AuthenticationError):
            w.login("senha-errada-123")
    w.clock.advance(minutes=16)
    assert w.login().access_token


def test_inactive_user_cannot_login():
    w = World()
    w.user.active = False
    with pytest.raises(AuthenticationError):
        w.login()


# ------------------------------------------------------------------ refresh
def test_refresh_returns_a_new_pair_and_consumes_the_old_token():
    w = World()
    first = w.login()
    second = w.service.refresh(first.refresh_token)
    assert second.refresh_token != first.refresh_token
    old = w.refresh_tokens.find_by_hash(
        w.tokens.hash_refresh_token(first.refresh_token)
    )
    new = w.refresh_tokens.find_by_hash(
        w.tokens.hash_refresh_token(second.refresh_token)
    )
    assert old.is_revoked() and old.replaced_by_id == new.id
    assert new.family_id == old.family_id  # a cadeia continua a mesma


def test_used_refresh_token_cannot_be_used_again():
    w = World()
    first = w.login()
    w.service.refresh(first.refresh_token)
    with pytest.raises(AuthenticationError):
        w.service.refresh(first.refresh_token)


def test_reusing_an_old_refresh_token_revokes_the_whole_family():
    w = World()
    first = w.login()
    second = w.service.refresh(first.refresh_token)
    with pytest.raises(AuthenticationError):
        w.service.refresh(first.refresh_token)  # reuso suspeito
    with pytest.raises(AuthenticationError):
        w.service.refresh(second.refresh_token)  # o token novo também caiu


def test_unknown_refresh_token_is_rejected():
    w = World()
    with pytest.raises(AuthenticationError):
        w.service.refresh("nao-existe")


def test_expired_refresh_token_is_rejected():
    w = World()
    pair = w.login()
    w.clock.advance(days=8)
    with pytest.raises(AuthenticationError):
        w.service.refresh(pair.refresh_token)


def test_refresh_is_rejected_when_the_user_was_deactivated():
    w = World()
    pair = w.login()
    w.user.active = False
    with pytest.raises(AuthenticationError):
        w.service.refresh(pair.refresh_token)


# ------------------------------------------------------------------ logout
def test_logout_revokes_the_refresh_token():
    w = World()
    pair = w.login()
    w.service.logout(w.user.id, pair.refresh_token)
    with pytest.raises(AuthenticationError):
        w.service.refresh(pair.refresh_token)


def test_logout_with_someone_elses_token_changes_nothing():
    w = World()
    pair = w.login()
    w.service.logout(uuid.uuid4(), pair.refresh_token)
    assert w.service.refresh(pair.refresh_token).access_token


def test_logout_with_an_unknown_token_is_harmless():
    w = World()
    w.service.logout(w.user.id, "nao-existe")


# ------------------------------------------------------------------ authenticate
def test_authenticate_returns_the_user_of_the_token():
    w = World()
    pair = w.login()
    assert w.service.authenticate(pair.access_token) is w.user


def test_authenticate_rejects_a_garbage_token():
    w = World()
    with pytest.raises(AuthenticationError):
        w.service.authenticate("lixo")


def test_authenticate_rejects_a_deactivated_user():
    w = World()
    pair = w.login()
    w.user.active = False
    with pytest.raises(AuthenticationError):
        w.service.authenticate(pair.access_token)


# ------------------------------------------------------------------ change_password
def test_change_password_with_wrong_current_password():
    w = World()
    with pytest.raises(InvalidCurrentPasswordError):
        w.service.change_password(w.user.id, "nao-e-a-atual", "Nova-Senha-Forte-123")


def test_change_password_rejects_a_weak_new_password():
    w = World()
    with pytest.raises(InvalidDataError):
        w.service.change_password(w.user.id, PASSWORD, "curta")


def test_change_password_updates_the_hash_and_revokes_every_session():
    w = World()
    pair = w.login()
    w.user.must_change_password = True
    w.service.change_password(w.user.id, PASSWORD, "Nova-Senha-Forte-123")
    assert w.user.password_hash == w.hasher.hash("Nova-Senha-Forte-123")
    assert w.user.must_change_password is False
    with pytest.raises(AuthenticationError):
        w.service.refresh(pair.refresh_token)
    assert w.login("Nova-Senha-Forte-123").access_token
