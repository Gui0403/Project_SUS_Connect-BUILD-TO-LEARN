import uuid
from dataclasses import asdict

from fastapi import APIRouter, Depends

from app.api.audit import RequestAudit, get_request_audit
from app.api.deps import require_roles
from app.api.pagination import Page, PageParams
from app.api.schemas import VaccineIn, VaccineOut
from app.api.services import actor_of, get_vaccine_service
from app.application.vaccine_service import VaccineService
from app.domain.user import Role, User
from app.domain.vaccine import VaccineData

router = APIRouter(tags=["vaccines"])

# Vacinas são dado clínico: só o médico registra e consulta (a recepção não vê).
doctor_only = require_roles(Role.DOCTOR)


@router.post(
    "/patients/{patient_id}/vaccines", response_model=VaccineOut, status_code=201
)
def register_vaccine(
    patient_id: uuid.UUID,
    body: VaccineIn,
    user: User = Depends(doctor_only),
    service: VaccineService = Depends(get_vaccine_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    vaccine = service.register(
        actor_of(user),
        patient_id,
        VaccineData(
            vaccine_name=body.vaccine_name,
            dose=body.dose,
            lot_number=body.lot_number,
            applied_at=body.applied_at,
        ),
    )
    audit.created(user, "Vaccine", vaccine.id, patient_id=vaccine.patient_id)
    return VaccineOut.model_validate(asdict(vaccine))


@router.get("/patients/{patient_id}/vaccines", response_model=Page[VaccineOut])
def list_vaccines(
    patient_id: uuid.UUID,
    page: PageParams = Depends(),
    user: User = Depends(doctor_only),
    service: VaccineService = Depends(get_vaccine_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    vaccines, total = service.list_for_patient(patient_id, page.limit, page.offset)
    audit.read_many(user, "Vaccine", [(v.id, v.patient_id) for v in vaccines])
    return Page[VaccineOut](
        items=[VaccineOut.model_validate(asdict(v)) for v in vaccines],
        total=total,
        limit=page.limit,
        offset=page.offset,
    )
