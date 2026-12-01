"""Implementação do AuditLogRepository. Só inclui e consulta: nunca altera nem apaga."""

import uuid
from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.domain.audit import AuditAction, AuditLog
from app.domain.user import Role
from app.infrastructure.database.models import AuditLog as AuditLogModel


def _to_entity(row: AuditLogModel) -> AuditLog:
    return AuditLog(
        id=row.id,
        actor_id=row.actor_id,
        actor_role=Role(row.actor_role) if row.actor_role else None,
        action=AuditAction(row.action),
        resource_type=row.resource_type,
        resource_id=row.resource_id,
        patient_id=row.patient_id,
        occurred_at=row.occurred_at,
        ip_address=row.ip_address,
    )


class SqlAlchemyAuditLogRepository:
    def __init__(self, session: Session):
        self._session = session

    def add(self, log: AuditLog) -> None:
        self._session.add(
            AuditLogModel(
                id=log.id,
                actor_id=log.actor_id,
                actor_role=log.actor_role.value if log.actor_role else None,
                action=log.action.value,
                resource_type=log.resource_type,
                resource_id=log.resource_id,
                patient_id=log.patient_id,
                occurred_at=log.occurred_at,
                ip_address=log.ip_address,
            )
        )
        self._session.flush()

    def list(
        self,
        patient_id: uuid.UUID | None,
        actor_id: uuid.UUID | None,
        action: AuditAction | None,
        since: datetime | None,
        until: datetime | None,
        limit: int,
        offset: int,
    ) -> tuple[list[AuditLog], int]:
        stmt = select(AuditLogModel)
        if patient_id is not None:
            stmt = stmt.where(AuditLogModel.patient_id == patient_id)
        if actor_id is not None:
            stmt = stmt.where(AuditLogModel.actor_id == actor_id)
        if action is not None:
            stmt = stmt.where(AuditLogModel.action == action.value)
        if since is not None:
            stmt = stmt.where(AuditLogModel.occurred_at >= since)
        if until is not None:
            stmt = stmt.where(AuditLogModel.occurred_at <= until)

        total = self._session.scalar(select(func.count()).select_from(stmt.subquery()))
        rows = self._session.scalars(
            stmt.order_by(AuditLogModel.occurred_at.desc(), AuditLogModel.id)
            .limit(limit)
            .offset(offset)
        ).all()
        return [_to_entity(r) for r in rows], total
