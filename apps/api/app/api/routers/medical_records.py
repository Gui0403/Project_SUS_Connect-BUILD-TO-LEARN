import uuid
from dataclasses import asdict

from fastapi import APIRouter, Depends

from app.api.audit import RequestAudit, get_request_audit
from app.api.deps import require_roles
from app.api.schemas import AddendumIn, AddendumOut, MedicalRecordIn, MedicalRecordOut
from app.api.services import actor_of, get_medical_record_service
from app.application.medical_record_service import MedicalRecordService
from app.domain.medical_record import MedicalRecord, MedicalRecordData
from app.domain.user import Role, User

router = APIRouter(tags=["medical-records"])

doctor_only = require_roles(Role.DOCTOR)


def _out(record: MedicalRecord) -> MedicalRecordOut:
    return MedicalRecordOut.model_validate(asdict(record))


@router.post(
    "/appointments/{appointment_id}/medical-record",
    response_model=MedicalRecordOut,
    status_code=201,
)
def register_medical_record(
    appointment_id: uuid.UUID,
    body: MedicalRecordIn,
    user: User = Depends(doctor_only),
    service: MedicalRecordService = Depends(get_medical_record_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    record = service.register(
        actor_of(user), appointment_id, MedicalRecordData(**body.model_dump())
    )
    audit.created(user, "MedicalRecord", record.id, patient_id=record.patient_id)
    return _out(record)


@router.get(
    "/appointments/{appointment_id}/medical-record", response_model=MedicalRecordOut
)
def get_medical_record(
    appointment_id: uuid.UUID,
    user: User = Depends(doctor_only),
    service: MedicalRecordService = Depends(get_medical_record_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    record = service.get_for_appointment(appointment_id)
    audit.read(user, "MedicalRecord", record.id, patient_id=record.patient_id)
    return _out(record)


@router.post(
    "/medical-records/{record_id}/addenda", response_model=AddendumOut, status_code=201
)
def add_addendum(
    record_id: uuid.UUID,
    body: AddendumIn,
    user: User = Depends(doctor_only),
    service: MedicalRecordService = Depends(get_medical_record_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    record, addendum = service.add_addendum(actor_of(user), record_id, body.text)
    audit.created(
        user, "MedicalRecordAddendum", addendum.id, patient_id=record.patient_id
    )
    return AddendumOut.model_validate(asdict(addendum))
