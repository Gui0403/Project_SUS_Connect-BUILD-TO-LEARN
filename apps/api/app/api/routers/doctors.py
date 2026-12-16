import uuid
from dataclasses import asdict

from fastapi import APIRouter, Depends, Response

from app.api.deps import require_roles
from app.api.pagination import Page, PageParams
from app.api.schemas import DoctorIn, DoctorOut
from app.api.services import get_doctor_service
from app.application.doctor_service import DoctorService
from app.domain.doctor import Doctor, DoctorData
from app.domain.user import Role, User

router = APIRouter(prefix="/doctors", tags=["doctors"])

any_staff = require_roles(Role.ADMIN, Role.DOCTOR, Role.RECEPTIONIST)
admin_only = require_roles(Role.ADMIN)


def _out(doctor: Doctor) -> DoctorOut:
    return DoctorOut.model_validate(asdict(doctor))


@router.post("", response_model=DoctorOut, status_code=201)
def register_doctor(
    body: DoctorIn,
    _user: User = Depends(admin_only),
    service: DoctorService = Depends(get_doctor_service),
):
    return _out(service.register(DoctorData(**body.model_dump())))


@router.get("", response_model=Page[DoctorOut])
def list_doctors(
    page: PageParams = Depends(),
    _user: User = Depends(any_staff),
    service: DoctorService = Depends(get_doctor_service),
):
    doctors, total = service.list(page.limit, page.offset)
    return Page[DoctorOut](
        items=[_out(d) for d in doctors],
        total=total,
        limit=page.limit,
        offset=page.offset,
    )


@router.get("/{doctor_id}", response_model=DoctorOut)
def get_doctor(
    doctor_id: uuid.UUID,
    _user: User = Depends(any_staff),
    service: DoctorService = Depends(get_doctor_service),
):
    return _out(service.get(doctor_id))


@router.put("/{doctor_id}", response_model=DoctorOut)
def update_doctor(
    doctor_id: uuid.UUID,
    body: DoctorIn,
    _user: User = Depends(admin_only),
    service: DoctorService = Depends(get_doctor_service),
):
    return _out(service.update(doctor_id, DoctorData(**body.model_dump())))


@router.delete("/{doctor_id}", status_code=204, response_class=Response)
def deactivate_doctor(
    doctor_id: uuid.UUID,
    _user: User = Depends(admin_only),
    service: DoctorService = Depends(get_doctor_service),
):
    service.deactivate(doctor_id)
    return Response(status_code=204)
