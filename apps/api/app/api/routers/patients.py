import uuid
from dataclasses import asdict

from fastapi import APIRouter, Depends, Response

from app.api.audit import RequestAudit, get_request_audit
from app.api.deps import require_roles
from app.api.pagination import Page, PageParams
from app.api.schemas import PatientIn, PatientOut
from app.api.services import get_patient_service
from app.application.patient_service import PatientService
from app.domain.patient import Address as DomainAddress
from app.domain.patient import Patient, PatientData
from app.domain.user import Role, User

router = APIRouter(prefix="/patients", tags=["patients"])

staff = require_roles(Role.DOCTOR, Role.RECEPTIONIST)
receptionist_only = require_roles(Role.RECEPTIONIST)


def _to_data(body: PatientIn) -> PatientData:
    return PatientData(
        full_name=body.full_name,
        cpf=body.cpf,
        cns=body.cns,
        birth_date=body.birth_date,
        sex=body.sex,
        phone=body.phone,
        email=body.email,
        address=DomainAddress(**body.address.model_dump()) if body.address else None,
    )


def _out(patient: Patient) -> PatientOut:
    return PatientOut.model_validate(asdict(patient))


@router.post("", response_model=PatientOut, status_code=201)
def register_patient(
    body: PatientIn,
    user: User = Depends(staff),
    service: PatientService = Depends(get_patient_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    patient = service.register(_to_data(body))
    audit.created(user, "Patient", patient.id, patient_id=patient.id)
    return _out(patient)


@router.get("", response_model=Page[PatientOut])
def search_patients(
    q: str | None = None,
    active: bool | None = None,
    page: PageParams = Depends(),
    user: User = Depends(staff),
    service: PatientService = Depends(get_patient_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    patients, total = service.search(q, page.limit, page.offset, active=active)
    audit.read_many(
        user, "Patient", [(p.id, p.id) for p in patients]
    )  # um registro por paciente exposto
    return Page[PatientOut](
        items=[_out(p) for p in patients],
        total=total,
        limit=page.limit,
        offset=page.offset,
    )


@router.get("/{patient_id}", response_model=PatientOut)
def get_patient(
    patient_id: uuid.UUID,
    user: User = Depends(staff),
    service: PatientService = Depends(get_patient_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    patient = service.get(patient_id)
    audit.read(user, "Patient", patient.id, patient_id=patient.id)
    return _out(patient)


@router.put("/{patient_id}", response_model=PatientOut)
def update_patient(
    patient_id: uuid.UUID,
    body: PatientIn,
    user: User = Depends(staff),
    service: PatientService = Depends(get_patient_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    patient = service.update(patient_id, _to_data(body))
    audit.updated(user, "Patient", patient.id, patient_id=patient.id)
    return _out(patient)


@router.post("/{patient_id}/reactivate", response_model=PatientOut)
def reactivate_patient(
    patient_id: uuid.UUID,
    user: User = Depends(receptionist_only),
    service: PatientService = Depends(get_patient_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    patient = service.reactivate(patient_id)
    audit.updated(user, "Patient", patient_id, patient_id=patient_id)
    return _out(patient)


@router.delete("/{patient_id}", status_code=204, response_class=Response)
def deactivate_patient(
    patient_id: uuid.UUID,
    user: User = Depends(receptionist_only),
    service: PatientService = Depends(get_patient_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    service.deactivate(patient_id)
    audit.deactivated(user, "Patient", patient_id, patient_id=patient_id)
    return Response(status_code=204)
