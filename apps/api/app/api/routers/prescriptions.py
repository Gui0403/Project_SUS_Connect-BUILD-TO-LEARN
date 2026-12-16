import uuid
from dataclasses import asdict

from fastapi import APIRouter, Depends

from app.api.audit import RequestAudit, get_request_audit
from app.api.deps import require_roles
from app.api.pagination import Page, PageParams
from app.api.schemas import PrescriptionIn, PrescriptionOut
from app.api.services import actor_of, get_prescription_service
from app.application.prescription_service import PrescriptionService
from app.domain.prescription import PrescriptionItemData
from app.domain.user import Role, User

router = APIRouter(tags=["prescriptions"])

doctor_only = require_roles(Role.DOCTOR)


@router.post(
    "/appointments/{appointment_id}/prescriptions",
    response_model=PrescriptionOut,
    status_code=201,
)
def issue_prescription(
    appointment_id: uuid.UUID,
    body: PrescriptionIn,
    user: User = Depends(doctor_only),
    service: PrescriptionService = Depends(get_prescription_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    items = [PrescriptionItemData(**item.model_dump()) for item in body.items]
    prescription = service.issue(actor_of(user), appointment_id, items)
    audit.created(
        user, "Prescription", prescription.id, patient_id=prescription.patient_id
    )
    return PrescriptionOut.model_validate(asdict(prescription))


@router.get(
    "/patients/{patient_id}/prescriptions", response_model=Page[PrescriptionOut]
)
def list_prescriptions(
    patient_id: uuid.UUID,
    page: PageParams = Depends(),
    user: User = Depends(doctor_only),
    service: PrescriptionService = Depends(get_prescription_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    prescriptions, total = service.list_for_patient(
        patient_id, page.limit, page.offset
    )
    audit.read_many(
        user, "Prescription", [(p.id, p.patient_id) for p in prescriptions]
    )
    return Page[PrescriptionOut](
        items=[PrescriptionOut.model_validate(asdict(p)) for p in prescriptions],
        total=total,
        limit=page.limit,
        offset=page.offset,
    )
