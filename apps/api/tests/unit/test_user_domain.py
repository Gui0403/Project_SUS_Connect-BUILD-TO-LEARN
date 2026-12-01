"""Regras de usuário: política de senha, vínculo com médico e bloqueio por tentativas."""

import uuid
from datetime import datetime, timedelta, timezone

import pytest

from app.domain.errors import InvalidDataError
from app.domain.user import (
    LOCKOUT_DURATION,
    MAX_FAILED_LOGINS,
    Role,
    User,
    ensure_role_link,
    normalize_email,
    validate_password,
)

NOW = datetime(2030, 1, 1, 12, 0, tzinfo=timezone.utc)


def make_user(**overrides) -> User:
    values = dict(
        email="Maria@Test.Local",
        password_hash="hash",
        full_name="Maria",
        role=Role.RECEPTIONIST,
        doctor_id=None,
        must_change_password=False,
    )
    values.update(overrides)
    return User.create(**values)


def test_normalize_email_trims_and_lowercases():
    assert normalize_email("  Maria@Test.Local ") == "maria@test.local"


def test_password_with_at_least_ten_characters_is_accepted():
    validate_password("Str0ng-Test-Pass!", "a@test.local")


def test_short_password_is_rejected():
    with pytest.raises(InvalidDataError):
        validate_password("curta", "a@test.local")


def test_password_equal_to_the_email_is_rejected():
    with pytest.raises(InvalidDataError):
        validate_password("Maria@Test.Local", "maria@test.local")


def test_doctor_user_requires_a_doctor_link():
    with pytest.raises(InvalidDataError):
        ensure_role_link(Role.DOCTOR, None)


def test_non_doctor_user_cannot_have_a_doctor_link():
    with pytest.raises(InvalidDataError):
        ensure_role_link(Role.RECEPTIONIST, uuid.uuid4())


def test_create_normalizes_the_email_and_starts_clean():
    user = make_user()
    assert user.email == "maria@test.local"
    assert (
        user.active is True
        and user.failed_login_attempts == 0
        and user.locked_until is None
    )


def test_create_rejects_a_blank_name():
    with pytest.raises(InvalidDataError):
        make_user(full_name="  ")


def test_account_is_locked_after_the_maximum_of_failed_logins():
    user = make_user()
    for _ in range(MAX_FAILED_LOGINS):
        assert user.is_locked(NOW) is False
        user.register_failed_login(NOW)
    assert user.is_locked(NOW) is True
    assert user.locked_until == NOW + LOCKOUT_DURATION


def test_failures_below_the_limit_do_not_lock():
    user = make_user()
    for _ in range(MAX_FAILED_LOGINS - 1):
        user.register_failed_login(NOW)
    assert user.is_locked(NOW) is False


def test_lock_expires_after_the_lockout_duration():
    user = make_user()
    for _ in range(MAX_FAILED_LOGINS):
        user.register_failed_login(NOW)
    assert user.is_locked(NOW + LOCKOUT_DURATION - timedelta(seconds=1)) is True
    assert user.is_locked(NOW + LOCKOUT_DURATION + timedelta(seconds=1)) is False


def test_successful_login_resets_the_counters():
    user = make_user()
    user.register_failed_login(NOW)
    user.register_failed_login(NOW)
    user.register_successful_login(NOW)
    assert (
        user.failed_login_attempts == 0
        and user.locked_until is None
        and user.last_login_at == NOW
    )


def test_change_password_clears_the_pending_change_flag():
    user = make_user(must_change_password=True)
    user.change_password("new-hash")
    assert user.password_hash == "new-hash" and user.must_change_password is False
