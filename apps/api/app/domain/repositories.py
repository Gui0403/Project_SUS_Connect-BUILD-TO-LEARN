"""Interfaces (portas) de persistência. O domínio define o que precisa; a infraestrutura implementa."""

import uuid
from datetime import datetime
from typing import Protocol

from app.domain.appointment import Appointment, AppointmentStatus
from app.domain.audit import AuditAction, AuditLog
from app.domain.doctor import Doctor
from app.domain.exam import Exam
from app.domain.medical_record import Addendum, MedicalRecord
from app.domain.patient import Patient
from app.domain.refresh_token import RefreshToken
from app.domain.prescription import Prescription
from app.domain.user import User
from app.domain.vaccine import Vaccine


class PatientRepository(Protocol):
    def get(self, patient_id: uuid.UUID) -> Patient | None: ...

    def find_by_cpf(self, cpf: str) -> Patient | None: ...

    def add(self, patient: Patient) -> None: ...

    def save(self, patient: Patient) -> None: ...

    def search(
        self, query: str | None, limit: int, offset: int, active: bool | None = None
    ) -> tuple[list[Patient], int]: ...

    def count(self, active: bool) -> int: ...


class DoctorRepository(Protocol):
    def get(self, doctor_id: uuid.UUID) -> Doctor | None: ...

    def find_by_license(
        self, license_number: str, license_state: str
    ) -> Doctor | None: ...

    def add(self, doctor: Doctor) -> None: ...

    def save(self, doctor: Doctor) -> None: ...

    def list(self, limit: int, offset: int) -> tuple[list[Doctor], int]: ...


class AppointmentRepository(Protocol):
    def get(self, appointment_id: uuid.UUID) -> Appointment | None: ...

    def add(self, appointment: Appointment) -> None: ...

    def save(self, appointment: Appointment) -> None: ...

    def list(
        self,
        patient_id: uuid.UUID | None,
        doctor_id: uuid.UUID | None,
        status: AppointmentStatus | None,
        limit: int,
        offset: int,
        scheduled_from: datetime | None = None,
    ) -> tuple[list[Appointment], int]: ...

    def count_by_status(self) -> dict[AppointmentStatus, int]: ...

    def count_upcoming(self, now: datetime) -> int: ...


class MedicalRecordRepository(Protocol):
    def get(self, record_id: uuid.UUID) -> MedicalRecord | None: ...

    def get_by_appointment(self, appointment_id: uuid.UUID) -> MedicalRecord | None: ...

    def exists_for_appointment(self, appointment_id: uuid.UUID) -> bool: ...

    def add(self, record: MedicalRecord) -> None: ...

    def add_addendum(self, record_id: uuid.UUID, addendum: Addendum) -> None: ...


class ExamRepository(Protocol):
    def get(self, exam_id: uuid.UUID) -> Exam | None: ...

    def add(self, exam: Exam) -> None: ...

    def list_by_patient(
        self, patient_id: uuid.UUID, limit: int, offset: int
    ) -> tuple[list[Exam], int]: ...


class UserRepository(Protocol):
    def get(self, user_id: uuid.UUID) -> User | None: ...

    def list(self, limit: int, offset: int) -> tuple[list[User], int]: ...

    def find_by_email(self, email: str) -> User | None: ...

    def add(self, user: User) -> None: ...

    def save(self, user: User) -> None: ...


class RefreshTokenRepository(Protocol):
    def add(self, token: RefreshToken) -> None: ...

    def find_by_hash(self, token_hash: str) -> RefreshToken | None: ...

    def save(self, token: RefreshToken) -> None: ...

    def revoke_family(self, family_id: uuid.UUID, now: datetime) -> None: ...

    def revoke_all_for_user(self, user_id: uuid.UUID, now: datetime) -> None: ...


class AuditLogRepository(Protocol):
    """Só existem `add` e `list`: não há como alterar nem apagar uma entrada."""

    def add(self, log: AuditLog) -> None: ...

    def list(
        self,
        patient_id: uuid.UUID | None,
        actor_id: uuid.UUID | None,
        action: AuditAction | None,
        since: datetime | None,
        until: datetime | None,
        limit: int,
        offset: int,
    ) -> tuple[list[AuditLog], int]: ...


class VaccineRepository(Protocol):
    def add(self, vaccine: Vaccine) -> None: ...

    def list_by_patient(
        self, patient_id: uuid.UUID, limit: int, offset: int
    ) -> tuple[list[Vaccine], int]: ...


class PrescriptionRepository(Protocol):
    def add(self, prescription: Prescription) -> None: ...

    def list_by_patient(
        self, patient_id: uuid.UUID, limit: int, offset: int
    ) -> tuple[list[Prescription], int]: ...
