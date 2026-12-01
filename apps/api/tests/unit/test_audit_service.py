import uuid
from datetime import timedelta

import pytest

from app.application.actor import Actor
from app.application.audit_service import AuditService
from app.domain.audit import AuditAction
from app.domain.errors import InvalidDataError
from app.domain.user import Role
from tests.unit.fakes import FakeClock, FakeUnitOfWork, InMemoryAuditLogRepository


class World:
    def __init__(self):
        self.logs = InMemoryAuditLogRepository()
        self.uow = FakeUnitOfWork()
        self.clock = FakeClock()
        self.service = AuditService(self.logs, self.uow, self.clock)
        self.actor = Actor(user_id=uuid.uuid4(), doctor_id=None, role=Role.RECEPTIONIST)


def test_record_persists_the_entry_with_the_clock_time_and_commits_once():
    w = World()
    patient_id = uuid.uuid4()
    log = w.service.record(
        actor=w.actor,
        action=AuditAction.READ,
        resource_type="Patient",
        resource_id=patient_id,
        patient_id=patient_id,
        ip_address="10.0.0.1",
    )
    assert w.logs.items == [log]
    assert log.occurred_at == w.clock.now
    assert (log.actor_id, log.actor_role, log.ip_address) == (
        w.actor.user_id,
        Role.RECEPTIONIST,
        "10.0.0.1",
    )
    assert w.uow.commits == 1


def test_record_accepts_no_actor_for_failed_logins_of_unknown_emails():
    w = World()
    log = w.service.record(
        actor=None, action=AuditAction.LOGIN_FAILED, resource_type="Auth"
    )
    assert log.actor_id is None and log.actor_role is None


def test_record_rejects_a_blank_resource_type_and_writes_nothing():
    w = World()
    with pytest.raises(InvalidDataError):
        w.service.record(actor=w.actor, action=AuditAction.READ, resource_type=" ")
    assert w.logs.items == [] and w.uow.commits == 0


def test_record_many_writes_one_entry_per_item_with_a_single_commit():
    w = World()
    p1, p2, p3 = uuid.uuid4(), uuid.uuid4(), uuid.uuid4()
    logs = w.service.record_many(
        actor=w.actor,
        action=AuditAction.READ,
        resource_type="Patient",
        items=[(p1, p1), (p2, p2), (p3, p3)],
    )
    assert [l.patient_id for l in logs] == [p1, p2, p3]
    assert len(w.logs.items) == 3 and w.uow.commits == 1


def test_record_many_with_no_items_does_nothing():
    w = World()
    assert (
        w.service.record_many(
            actor=w.actor, action=AuditAction.READ, resource_type="Patient", items=[]
        )
        == []
    )
    assert w.uow.commits == 0


def test_search_filters_by_patient_actor_and_action():
    w = World()
    patient, other = uuid.uuid4(), uuid.uuid4()
    w.service.record(
        actor=w.actor,
        action=AuditAction.READ,
        resource_type="Patient",
        patient_id=patient,
    )
    w.service.record(
        actor=w.actor,
        action=AuditAction.UPDATE,
        resource_type="Patient",
        patient_id=patient,
    )
    w.service.record(
        actor=None, action=AuditAction.READ, resource_type="Patient", patient_id=other
    )

    by_patient, total = w.service.search(patient, None, None, None, None, 10, 0)
    assert total == 2
    by_action, _ = w.service.search(None, None, AuditAction.UPDATE, None, None, 10, 0)
    assert [l.action for l in by_action] == [AuditAction.UPDATE]
    by_actor, _ = w.service.search(None, w.actor.user_id, None, None, None, 10, 0)
    assert len(by_actor) == 2


def test_search_filters_by_period_and_paginates_newest_first():
    w = World()
    for _ in range(3):
        w.service.record(
            actor=w.actor, action=AuditAction.READ, resource_type="Patient"
        )
        w.clock.advance(minutes=10)
    items, total = w.service.search(None, None, None, None, None, 2, 0)
    assert (
        total == 3 and len(items) == 2 and items[0].occurred_at > items[1].occurred_at
    )

    start = w.clock.now - timedelta(
        minutes=25
    )  # entradas em t+0, t+10 e t+20; o relógio está em t+30
    recent, total_recent = w.service.search(None, None, None, start, None, 10, 0)
    assert total_recent == 2
    nothing, total_none = w.service.search(
        None, None, None, w.clock.now + timedelta(days=1), None, 10, 0
    )
    assert total_none == 0 and nothing == []
