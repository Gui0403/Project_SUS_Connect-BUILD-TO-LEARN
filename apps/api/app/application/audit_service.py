"""Casos de uso de auditoria (UC17): registrar acessos e consultar o histórico."""

import uuid
from collections.abc import Callable, Sequence
from datetime import datetime

from app.application.actor import Actor
from app.application.clock import utcnow
from app.application.ports import UnitOfWork
from app.domain.audit import AuditAction, AuditLog
from app.domain.repositories import AuditLogRepository


class AuditService:
    def __init__(
        self,
        logs: AuditLogRepository,
        uow: UnitOfWork,
        clock: Callable[[], datetime] = utcnow,
    ):
        self._logs = logs
        self._uow = uow
        self._clock = clock

    def _build(
        self,
        actor: Actor | None,
        action: AuditAction,
        resource_type: str,
        resource_id: uuid.UUID | None,
        patient_id: uuid.UUID | None,
        ip_address: str | None,
    ) -> AuditLog:
        return AuditLog.record(
            actor_id=actor.user_id if actor else None,
            actor_role=actor.role if actor else None,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            patient_id=patient_id,
            occurred_at=self._clock(),
            ip_address=ip_address,
        )

    def record(
        self,
        *,
        actor: Actor | None,
        action: AuditAction,
        resource_type: str,
        resource_id: uuid.UUID | None = None,
        patient_id: uuid.UUID | None = None,
        ip_address: str | None = None,
    ) -> AuditLog:
        log = self._build(actor, action, resource_type, resource_id, patient_id, ip_address)
        self._logs.add(log)
        self._uow.commit()
        return log

    def record_many(
        self,
        *,
        actor: Actor | None,
        action: AuditAction,
        resource_type: str,
        items: Sequence[tuple[uuid.UUID, uuid.UUID | None]],
        ip_address: str | None = None,
    ) -> list[AuditLog]:
        """Uma entrada por item (ex.: um paciente por linha de uma busca), com um único commit."""
        if not items:
            return []
        logs = [self._build(actor, action, resource_type, rip, pid, ip_address) for rip, pid in items]
        for log in logs:
            self._logs.add(log)
        self._uow.commit()
        return logs

    def search(
                self,
        patient_id: uuid.UUID | None,
        actor_id: uuid.UUID | None,
        action: AuditAction | None,
        since: datetime | None,
        until: datetime | None,
        limit: int,
        offset: int,
    ) -> tuple[list[AuditLog], int]:
        return self._logs.list(patient_id, actor_id, action, since, until, limit, offset)