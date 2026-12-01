"""Uma entrada de auditoria é imutável por construção."""

import uuid
from dataclasses import FrozenInstanceError
from datetime import datetime, timezone

import pytest

from app.domain.audit import AuditAction, AuditLog
from app.domain.errors import InvalidDataError
from app.domain.user import Role

NOW = datetime(2030, 1, 1, 12, 0, tzinfo=timezone.utc)


def make_log(**overrides) -> AuditLog:
    values = dict(
        actor_id=uuid.uuid4(),
        actor_role=Role.DOCTOR,
        action=AuditAction.READ,
        resource_type="Patient",
        resource_id=uuid.uuid4(),
        patient_id=uuid.uuid4(),
        occurred_at=NOW,
        ip_address="10.0.0.1",
    )
    values.update(overrides)
    return AuditLog.record(**values)


def test_record_creates_an_entry_with_its_own_id():
    log = make_log()
    assert (
        log.id is not None and log.action == AuditAction.READ and log.occurred_at == NOW
    )


def test_two_entries_never_share_an_id():
    assert make_log().id != make_log().id


def test_entry_without_actor_is_allowed_for_unknown_login():
    log = make_log(
        actor_id=None,
        actor_role=None,
        action=AuditAction.LOGIN_FAILED,
        resource_id=None,
        patient_id=None,
    )
    assert log.actor_id is None and log.actor_role is None


def test_blank_resource_type_is_rejected():
    with pytest.raises(InvalidDataError):
        make_log(resource_type="   ")


def test_an_entry_cannot_be_modified_after_creation():
    log = make_log()
    with pytest.raises(FrozenInstanceError):
        log.ip_address = "adulterado"
    with pytest.raises(FrozenInstanceError):
        log.action = AuditAction.LOGOUT


def test_every_action_in_the_architecture_doc_exists():
    names = {a.value for a in AuditAction}
    assert names == {
        "READ",
        "CREATE",
        "UPDATE",
        "DEACTIVATE",
        "LOGIN_SUCCESS",
        "LOGIN_FAILED",
        "LOGOUT",
        "ACCESS_DENIED",
    }
