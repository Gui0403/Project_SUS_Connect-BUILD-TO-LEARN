from fastapi import APIRouter, Depends

from app.api.deps import require_roles
from app.api.schemas import AppointmentCountsOut, DashboardOut, PatientCountsOut
from app.api.services import get_dashboard_service
from app.application.dashboard_service import DashboardService
from app.domain.user import Role, User

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

# Todos os perfis veem contagens gerais. São agregados, nunca dados clínicos de um paciente.
any_role = require_roles(Role.ADMIN, Role.DOCTOR, Role.RECEPTIONIST)


@router.get("/summary", response_model=DashboardOut)
def dashboard_summary(
    _user: User = Depends(any_role),
    service: DashboardService = Depends(get_dashboard_service),
):
    summary = service.summary()
    return DashboardOut(
        patients=PatientCountsOut(active=summary.patients_active, inactive=summary.patients_inactive),
        appointments=AppointmentCountsOut(
            scheduled=summary.appointments_scheduled,
            completed=summary.appointments_completed,
            cancelled=summary.appointments_cancelled,
            upcoming=summary.appointments_upcoming,
        ),
    )
