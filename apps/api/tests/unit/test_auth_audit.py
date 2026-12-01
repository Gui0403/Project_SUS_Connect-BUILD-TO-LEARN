"""O AuthService registra LOGIN_SUCCESS, LOGIN_FAILED e LOGOUT, sem conhecer o AuditService."""

import pytest

from app.application.auth_service import AuthService
from app.domain.audit import AuditAction
from app.domain.errors import AuthenticationError
from app.domain.user import MAX_FAILED_LOGINS, Role, User
from tests.unit.fakes import (
    FakeAuditRecorder,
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
        self.hasher = FakePasswordHasher()
        self.audit = FakeAuditRecorder()
        self.service = AuthService(
            self.users,
            InMemoryRefreshTokenRepository(),
            self.hasher,
            FakeTokenService(),
            FakeUnitOfWork(),
            FakeClock(),
            audit=self.audit,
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

    def actions(self):
        return [c["action"] for c in self.audit.calls]


def test_successful_login_is_audited_with_actor_and_ip():
    w = World()
    w.service.login("maria@test.local", PASSWORD, ip_address="10.0.0.9")
    call = w.audit.calls[0]
    assert call["action"] == AuditAction.LOGIN_SUCCESS
    assert (
        call["actor"].user_id == w.user.id and call["actor"].role == Role.RECEPTIONIST
    )
    assert call["ip_address"] == "10.0.0.9" and call["resource_type"] == "Auth"


def test_wrong_password_is_audited_as_a_failure_of_that_user():
    w = World()
    with pytest.raises(AuthenticationError):
        w.service.login("maria@test.local", "senha-errada-123", ip_address="10.0.0.9")
    assert w.actions() == [AuditAction.LOGIN_FAILED]
    assert w.audit.calls[0]["actor"].user_id == w.user.id


def test_unknown_email_is_audited_without_actor():
    w = World()
    with pytest.raises(AuthenticationError):
        w.service.login("ninguem@test.local", PASSWORD)
    assert w.actions() == [AuditAction.LOGIN_FAILED]
    assert w.audit.calls[0]["actor"] is None


def test_attempts_on_a_locked_account_are_audited_too():
    w = World()
    for _ in range(MAX_FAILED_LOGINS):
        with pytest.raises(AuthenticationError):
            w.service.login("maria@test.local", "senha-errada-123")
    with pytest.raises(AuthenticationError):
        w.service.login("maria@test.local", PASSWORD)  # senha certa, conta bloqueada
    assert w.actions() == [AuditAction.LOGIN_FAILED] * (MAX_FAILED_LOGINS + 1)


def test_logout_is_audited_with_the_actor():
    w = World()
    pair = w.service.login("maria@test.local", PASSWORD)
    w.service.logout(w.user.id, pair.refresh_token, ip_address="10.0.0.9")
    assert w.actions() == [AuditAction.LOGIN_SUCCESS, AuditAction.LOGOUT]
    assert w.audit.calls[1]["actor"].user_id == w.user.id


def test_the_service_still_works_without_an_audit_recorder():
    w = World()
    plain = AuthService(
        w.users,
        InMemoryRefreshTokenRepository(),
        w.hasher,
        FakeTokenService(),
        FakeUnitOfWork(),
    )
    assert plain.login("maria@test.local", PASSWORD).access_token
