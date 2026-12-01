import uuid
from dataclasses import asdict

from fastapi import APIRouter, Depends
from pydantic import AwareDatetime

from app.api.deps import require_roles
from app.api.pagination import Page, PageParams
from app.api.schemas import AuditLogOut
from app.api.services import get_audit_service
from app.application.audit_service import AuditService
from app.domain.audit import AuditAction
from app.domain.user import Role, User

router = APIRouter(prefix="/audit-logs", tags=["audit"])

admin_only = require_roles(Role.ADMIN)


@router.get("", response_model=Page[AuditLogOut])
def list_audit_logs(
    patient_id: uuid.UUID | None = None,
    actor_id: uuid.UUID | None = None,
    action: AuditAction | None = None,
    since: AwareDatetime | None = None,
    until: AwareDatetime | None = None,
    page: PageParams = Depends(),
    _admin: User = Depends(admin_only),
    service: AuditService = Depends(get_audit_service),
):
    """Só consulta. Não existe rota para alterar ou apagar uma entrada."""
    logs, total = service.search(
        patient_id, actor_id, action, since, until, page.limit, page.offset
    )
    return Page[AuditLogOut](
        items=[AuditLogOut.model_validate(asdict(log)) for log in logs],
        total=total,
        limit=page.limit,
        offset=page.offset,
    )
