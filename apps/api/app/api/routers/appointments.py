import uuid
from datetime import datetime
from dataclasses import asdict

from fastapi import APIRouter, Depends

from app.api.audit import RequestAudit, get_request_audit
from app.api.deps import require_roles
from app.api.pagination import Page, PageParams
from app.api.schemas import AppointmentIn, AppointmentOut
from app.api.services import actor_of, get_appointment_service
from app.application.appointment_service import AppointmentService
from app.domain.appointment import Appointment, AppointmentData, AppointmentStatus
from app.domain.user import Role, User

router = APIRouter(prefix="/appointments", tags=["appointments"])

staff = require_roles(Role.DOCTOR, Role.RECEPTIONIST)
doctor_only = require_roles(Role.DOCTOR)


def _to_data(body: AppointmentIn) -> AppointmentData:
    return AppointmentData(
        patient_id=body.patient_id,
        doctor_id=body.doctor_id,
        scheduled_at=body.scheduled_at,
        reason=body.reason,
    )


def _out(appointment: Appointment) -> AppointmentOut:
    return AppointmentOut.model_validate(asdict(appointment))


@router.post("", response_model=AppointmentOut, status_code=201)
def schedule_appointment(
    body: AppointmentIn,
    user: User = Depends(staff),
    service: AppointmentService = Depends(get_appointment_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    appointment = service.schedule(_to_data(body))
    audit.created(
        user, "Appointment", appointment.id, patient_id=appointment.patient_id
    )
    return _out(appointment)


@router.get("", response_model=Page[AppointmentOut])
def list_appointments(
    patient_id: uuid.UUID | None = None,
    doctor_id: uuid.UUID | None = None,
    status: AppointmentStatus | None = None,
    scheduled_from: datetime | None = None,
    page: PageParams = Depends(),
    user: User = Depends(staff),
    service: AppointmentService = Depends(get_appointment_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    items, total = service.list(
        patient_id, doctor_id, status, page.limit, page.offset, scheduled_from=scheduled_from
    )
    audit.read_many(user, "Appointment", [(a.id, a.patient_id) for a in items])
    return Page[AppointmentOut](
        items=[_out(a) for a in items],
        total=total,
        limit=page.limit,
        offset=page.offset,
    )


@router.get("/{appointment_id}", response_model=AppointmentOut)
def get_appointment(
    appointment_id: uuid.UUID,
    user: User = Depends(staff),
    service: AppointmentService = Depends(get_appointment_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    appointment = service.get(appointment_id)
    audit.read(user, "Appointment", appointment.id, patient_id=appointment.patient_id)
    return _out(appointment)


@router.put("/{appointment_id}", response_model=AppointmentOut)
def update_appointment(
    appointment_id: uuid.UUID,
    body: AppointmentIn,
    user: User = Depends(staff),
    service: AppointmentService = Depends(get_appointment_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    appointment = service.update(appointment_id, _to_data(body))
    audit.updated(
        user, "Appointment", appointment.id, patient_id=appointment.patient_id
    )
    return _out(appointment)


@router.post("/{appointment_id}/cancel", response_model=AppointmentOut)
def cancel_appointment(
    appointment_id: uuid.UUID,
    user: User = Depends(staff),
    service: AppointmentService = Depends(get_appointment_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    appointment = service.cancel(appointment_id)
    audit.updated(
        user, "Appointment", appointment.id, patient_id=appointment.patient_id
    )
    return _out(appointment)


@router.post("/{appointment_id}/complete", response_model=AppointmentOut)
def complete_appointment(
    appointment_id: uuid.UUID,
    user: User = Depends(doctor_only),
    service: AppointmentService = Depends(get_appointment_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    appointment = service.complete(actor_of(user), appointment_id)
    audit.updated(
        user, "Appointment", appointment.id, patient_id=appointment.patient_id
    )
    return _out(appointment)
