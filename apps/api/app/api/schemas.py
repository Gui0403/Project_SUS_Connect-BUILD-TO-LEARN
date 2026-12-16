import re
import uuid
from dataclasses import asdict
from typing import Annotated, Optional
from datetime import date, datetime, timezone

from pydantic import AfterValidator, AwareDatetime, BaseModel, ConfigDict, Field

from app.domain.appointment import AppointmentStatus
from app.domain.audit import AuditAction
from app.domain.patient import Sex
from app.domain.user import Role, User

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _normalize_email(value: str) -> str:
    value = value.strip().lower()
    if not _EMAIL_RE.match(value):
        raise ValueError("invalid email")
    return value


# Não usamos EmailStr: o email-validator rejeita domínios como ".local" (usados em dev/testes).
Email = Annotated[str, AfterValidator(_normalize_email)]
UF = Annotated[str, Field(min_length=2, max_length=2), AfterValidator(str.upper)]


def _to_utc(value: datetime) -> datetime:
    return value.astimezone(timezone.utc)


# Datetime com fuso obrigatório (sem fuso → 422), normalizado para UTC.
UtcDatetime = Annotated[AwareDatetime, AfterValidator(_to_utc)]


# ---------------------------------------------------------------- auth / users
class LoginRequest(BaseModel):
    email: str
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class LogoutRequest(BaseModel):
    refresh_token: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str


class UserCreate(BaseModel):
    """Só o formato. A política de senha e o vínculo com médico são regras do domínio."""

    email: Email
    password: str
    full_name: Annotated[str, Field(min_length=1, max_length=200)]
    role: Role
    doctor_id: Optional[uuid.UUID] = None


class PasswordResetIn(BaseModel):
    """Só o formato. A política de senha é regra do domínio."""

    password: str


class UserOut(BaseModel):
    """Nunca expõe password_hash: o campo simplesmente não existe aqui."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    full_name: str
    role: Role
    doctor_id: Optional[uuid.UUID]
    active: bool
    must_change_password: bool

    @classmethod
    def from_domain(cls, user: User) -> "UserOut":
        return cls.model_validate(asdict(user))


# ---------------------------------------------------------------- doctors
class DoctorIn(BaseModel):
    full_name: Annotated[str, Field(min_length=1, max_length=200)]
    license_number: Annotated[str, Field(min_length=1, max_length=20)]
    license_state: UF
    specialty: Annotated[str, Field(min_length=1, max_length=100)]


class DoctorOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    license_number: str
    license_state: str
    specialty: str
    active: bool


# ---------------------------------------------------------------- patients
class Address(BaseModel):
    street: str
    number: str
    district: str
    city: str
    state: UF
    zip_code: str


class PatientIn(BaseModel):
    full_name: Annotated[str, Field(min_length=1, max_length=200)]
    cpf: str
    cns: Optional[str] = None
    birth_date: date
    sex: Sex
    phone: Optional[Annotated[str, Field(max_length=20)]] = None
    email: Optional[Email] = None
    address: Optional[Address] = None


class PatientOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    cpf: str
    cns: Optional[str]
    birth_date: date
    sex: Sex
    phone: Optional[str]
    email: Optional[str]
    address: Optional[Address]
    active: bool


# ---------------------------------------------------------------- appointments
class AppointmentIn(BaseModel):
    patient_id: uuid.UUID
    doctor_id: uuid.UUID
    scheduled_at: UtcDatetime
    reason: Annotated[str, Field(min_length=1, max_length=500)]


class AppointmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    patient_id: uuid.UUID
    doctor_id: uuid.UUID
    scheduled_at: datetime
    status: AppointmentStatus
    reason: str


# ---------------------------------------------------------------- medical records
class MedicalRecordIn(BaseModel):
    anamnesis: Annotated[str, Field(min_length=1)]
    diagnosis: Annotated[str, Field(min_length=1)]
    cid10_code: Optional[Annotated[str, Field(max_length=10)]] = None
    conduct: Annotated[str, Field(min_length=1)]


class AddendumIn(BaseModel):
    text: Annotated[str, Field(min_length=1)]


class AddendumOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    author_id: uuid.UUID
    text: str
    created_at: datetime


class MedicalRecordOut(BaseModel):
    id: uuid.UUID
    appointment_id: uuid.UUID
    patient_id: uuid.UUID
    anamnesis: str
    diagnosis: str
    cid10_code: Optional[str]
    conduct: str
    created_at: datetime
    addenda: list[AddendumOut]


# ---------------------------------------------------------------- exams
class ExamOut(BaseModel):
    """Nunca expõe storage_key: o cliente não precisa saber onde o arquivo está."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    patient_id: uuid.UUID
    appointment_id: Optional[uuid.UUID]
    name: str
    performed_at: date
    file_name: str
    content_type: str
    size_bytes: int
    sha256: str
    created_at: datetime


# ---------------------------------------------------------------- audit
class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    actor_id: Optional[uuid.UUID]
    actor_role: Optional[Role]
    action: AuditAction
    resource_type: str
    resource_id: Optional[uuid.UUID]
    patient_id: Optional[uuid.UUID]
    occurred_at: datetime
    ip_address: Optional[str]


# ---------------------------------------------------------------- dashboard
class PatientCountsOut(BaseModel):
    active: int
    inactive: int


class AppointmentCountsOut(BaseModel):
    scheduled: int
    completed: int
    cancelled: int
    upcoming: int


class DashboardOut(BaseModel):
    patients: PatientCountsOut
    appointments: AppointmentCountsOut


# ---------------------------------------------------------------- vacinas
class VaccineIn(BaseModel):
    vaccine_name: Annotated[str, Field(min_length=1, max_length=120)]
    dose: Annotated[str, Field(min_length=1, max_length=50)]
    lot_number: Optional[Annotated[str, Field(max_length=50)]] = None
    applied_at: date


class VaccineOut(BaseModel):
    id: uuid.UUID
    patient_id: uuid.UUID
    vaccine_name: str
    dose: str
    lot_number: Optional[str]
    applied_at: date
    recorded_by: uuid.UUID
    created_at: datetime


# ---------------------------------------------------------------- prescrições
class PrescriptionItemIn(BaseModel):
    medication: Annotated[str, Field(min_length=1, max_length=200)]
    dosage: Annotated[str, Field(min_length=1, max_length=200)]
    frequency: Annotated[str, Field(min_length=1, max_length=200)]
    duration: Annotated[str, Field(min_length=1, max_length=100)]
    instructions: Optional[Annotated[str, Field(max_length=500)]] = None


class PrescriptionIn(BaseModel):
    items: Annotated[list[PrescriptionItemIn], Field(min_length=1, max_length=20)]


class PrescriptionItemOut(BaseModel):
    id: uuid.UUID
    medication: str
    dosage: str
    frequency: str
    duration: str
    instructions: Optional[str]


class PrescriptionOut(BaseModel):
    id: uuid.UUID
    appointment_id: uuid.UUID
    patient_id: uuid.UUID
    doctor_id: uuid.UUID
    created_at: datetime
    items: list[PrescriptionItemOut]
