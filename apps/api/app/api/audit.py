"""Ajudante de auditoria da requisição: junta o usuário autenticado, o IP de origem e o AuditService."""

import uuid
from collections.abc import Iterable

from fastapi import Depends, Request

from app.api.services import actor_of, get_audit_service
from app.application.audit_service import AuditService
from app.domain.audit import AuditAction
from app.domain.user import User


def client_ip(request: Request) -> str | None:
    """IP de quem chamou. Atrás de um proxy reverso, este valor seria o do proxy (ver docs)."""
    return request.client.host if request.client else None


class RequestAudit:
    def __init__(self, service: AuditService, ip_address: str | None):
        self._service = service
        self._ip = ip_address

    def _record(
        self,
        user: User,
        action: AuditAction,
        resource_type: str,
        resource_id: uuid.UUID | None,
        patient_id: uuid.UUID | None,
    ) -> None:
        self._service.record(
            actor=actor_of(user),
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            patient_id=patient_id,
            ip_address=self._ip,
        )

    def read(
        self,
        user: User,
        resource_type: str,
        resource_id: uuid.UUID | None = None,
        patient_id=None,
    ) -> None:
        self._record(user, AuditAction.READ, resource_type, resource_id, patient_id)

    def read_many(
        self,
        user: User,
        resource_type: str,
        items: Iterable[tuple[uuid.UUID, uuid.UUID | None]],
    ) -> None:
        """Uma entrada por item exposto (ex.: cada paciente de uma busca)."""
        self._service.record_many(
            actor=actor_of(user),
            action=AuditAction.READ,
            resource_type=resource_type,
            items=list(items),
            ip_address=self._ip,
        )

    def created(
        self, user: User, resource_type: str, resource_id: uuid.UUID, patient_id=None
    ) -> None:
        self._record(user, AuditAction.CREATE, resource_type, resource_id, patient_id)

    def updated(
        self, user: User, resource_type: str, resource_id: uuid.UUID, patient_id=None
    ) -> None:
        self._record(user, AuditAction.UPDATE, resource_type, resource_id, patient_id)

    def deactivated(
        self, user: User, resource_type: str, resource_id: uuid.UUID, patient_id=None
    ) -> None:
        self._record(
            user, AuditAction.DEACTIVATE, resource_type, resource_id, patient_id
        )

    def denied(self, user: User, endpoint: str) -> None:
        self._record(user, AuditAction.ACCESS_DENIED, endpoint, None, None)


def get_request_audit(
    request: Request, service: AuditService = Depends(get_audit_service)
) -> RequestAudit:
    return RequestAudit(service, client_ip(request))
