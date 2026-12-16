"""Implementações em memória dos repositórios: permitem testar os services sem banco."""

import uuid
from datetime import datetime, timedelta, timezone

from app.domain.appointment import Appointment, AppointmentStatus
from app.domain.audit import AuditLog
from app.domain.doctor import Doctor
from app.domain.errors import AuthenticationError, ConflictError
from app.domain.exam import Exam
from app.domain.medical_record import Addendum, MedicalRecord
from app.domain.patient import Patient
from app.domain.prescription import Prescription
from app.domain.refresh_token import RefreshToken
from app.domain.user import User
from app.domain.validators import only_digits
from app.domain.vaccine import Vaccine


class InMemoryPatientRepository:
    def __init__(self):
        self.items: dict[uuid.UUID, Patient] = {}

    def get(self, patient_id):
        return self.items.get(patient_id)

    def find_by_cpf(self, cpf):
        return next((p for p in self.items.values() if p.cpf == cpf), None)

    def add(self, patient: Patient):
        self.items[patient.id] = patient

    def save(self, patient: Patient):
        self.items[patient.id] = patient

    def search(self, query, limit, offset, active=None):
        items = sorted(self.items.values(), key=lambda p: p.full_name)
        if active is not None:
            items = [p for p in items if p.active == active]
        if query and query.strip():
            term = query.strip().lower()
            digits = only_digits(query)
            items = [
                p
                for p in items
                if term in p.full_name.lower()
                or (len(digits) == 11 and p.cpf == digits)
            ]
        return items[offset : offset + limit], len(items)

    def count(self, active):
        return sum(1 for p in self.items.values() if p.active == active)


class InMemoryDoctorRepository:
    def __init__(self):
        self.items: dict[uuid.UUID, Doctor] = {}

    def get(self, doctor_id):
        return self.items.get(doctor_id)

    def find_by_license(self, license_number, license_state):
        return next(
            (
                d
                for d in self.items.values()
                if d.license_number == license_number
                and d.license_state == license_state
            ),
            None,
        )

    def add(self, doctor: Doctor):
        self.items[doctor.id] = doctor

    def save(self, doctor: Doctor):
        self.items[doctor.id] = doctor

    def list(self, limit, offset):
        items = sorted(self.items.values(), key=lambda d: d.full_name)
        return items[offset : offset + limit], len(items)


class FakeUnitOfWork:
    def __init__(self):
        self.commits = 0
        self.rollbacks = 0

    def commit(self):
        self.commits += 1

    def rollback(self):
        self.rollbacks += 1


class InMemoryAppointmentRepository:
    def __init__(self):
        self.items: dict[uuid.UUID, Appointment] = {}

    def get(self, appointment_id):
        return self.items.get(appointment_id)

    def add(self, appointment: Appointment):
        self.items[appointment.id] = appointment

    def save(self, appointment: Appointment):
        self.items[appointment.id] = appointment

    def list(self, patient_id, doctor_id, status, limit, offset, scheduled_from=None):
        items = sorted(self.items.values(), key=lambda a: (a.scheduled_at, str(a.id)))
        if scheduled_from is not None:
            items = [a for a in items if a.scheduled_at >= scheduled_from]
        if patient_id is not None:
            items = [a for a in items if a.patient_id == patient_id]
        if doctor_id is not None:
            items = [a for a in items if a.doctor_id == doctor_id]
        if status is not None:
            items = [a for a in items if a.status == status]
        return items[offset : offset + limit], len(items)

    def count_by_status(self):
        counts = {status: 0 for status in AppointmentStatus}
        for appointment in self.items.values():
            counts[appointment.status] += 1
        return counts

    def count_upcoming(self, now):
        return sum(
            1
            for a in self.items.values()
            if a.status == AppointmentStatus.SCHEDULED and a.scheduled_at >= now
        )


class InMemoryMedicalRecordRepository:
    def __init__(self):
        self.items: dict[uuid.UUID, MedicalRecord] = {}

    def get(self, record_id):
        return self.items.get(record_id)

    def get_by_appointment(self, appointment_id):
        return next(
            (r for r in self.items.values() if r.appointment_id == appointment_id), None
        )

    def exists_for_appointment(self, appointment_id):
        return self.get_by_appointment(appointment_id) is not None

    def add(self, record: MedicalRecord):
        self.items[record.id] = record

    def add_addendum(self, record_id, addendum: Addendum):
        # o addendum já foi anexado à entidade em memória por MedicalRecord.add_addendum
        assert addendum in self.items[record_id].addenda


class InMemoryExamRepository:
    def __init__(self):
        self.items: dict[uuid.UUID, Exam] = {}

    def get(self, exam_id):
        return self.items.get(exam_id)

    def add(self, exam: Exam):
        self.items[exam.id] = exam

    def list_by_patient(self, patient_id, limit, offset):
        items = [e for e in self.items.values() if e.patient_id == patient_id]
        items.sort(key=lambda e: (e.performed_at, e.created_at), reverse=True)
        return items[offset : offset + limit], len(items)


class InMemoryFileStorage:
    def __init__(self):
        self.files: dict[str, bytes] = {}

    def save(self, key, data):
        self.files[key] = data

    def read(self, key):
        if key not in self.files:
            raise FileNotFoundError(key)
        return self.files[key]

    def delete(self, key):
        self.files.pop(key, None)


class FailingUnitOfWork(FakeUnitOfWork):
    """Simula o banco falhando na hora de confirmar."""

    def commit(self):
        raise RuntimeError("database down")


class InMemoryUserRepository:
    def __init__(self):
        self.items: dict[uuid.UUID, User] = {}

    def get(self, user_id):
        return self.items.get(user_id)

    def find_by_email(self, email):
        return next((u for u in self.items.values() if u.email == email), None)

    def list(self, limit, offset):
        items = sorted(self.items.values(), key=lambda u: u.email)
        return items[offset : offset + limit], len(items)

    def add(self, user: User):
        # imita as restrições de unicidade do banco
        if self.find_by_email(user.email) is not None:
            raise ConflictError("User already exists or doctor already linked")
        if user.doctor_id is not None and any(
            u.doctor_id == user.doctor_id for u in self.items.values()
        ):
            raise ConflictError("User already exists or doctor already linked")
        self.items[user.id] = user

    def save(self, user: User):
        self.items[user.id] = user


class InMemoryRefreshTokenRepository:
    def __init__(self):
        self.items: dict[uuid.UUID, RefreshToken] = {}

    def add(self, token: RefreshToken):
        self.items[token.id] = token

    def find_by_hash(self, token_hash):
        return next(
            (t for t in self.items.values() if t.token_hash == token_hash), None
        )

    def save(self, token: RefreshToken):
        self.items[token.id] = token

    def revoke_family(self, family_id, now):
        for token in self.items.values():
            if token.family_id == family_id and token.revoked_at is None:
                token.revoked_at = now

    def revoke_all_for_user(self, user_id, now):
        for token in self.items.values():
            if token.user_id == user_id and token.revoked_at is None:
                token.revoked_at = now


class FakePasswordHasher:
    """Não faz hash de verdade (seria lento nos testes): só marca o texto."""

    def __init__(self):
        self.burns = 0

    def hash(self, password):
        return f"hashed::{password}"

    def verify(self, password, password_hash):
        return password_hash == f"hashed::{password}"

    def burn(self):
        self.burns += 1


class FakeTokenService:
    refresh_token_ttl = timedelta(days=7)

    def __init__(self):
        self._counter = 0

    def create_access_token(self, user_id, role):
        return f"access|{user_id}|{role}"

    def decode_access_token(self, token):
        parts = token.split("|")
        if len(parts) != 3 or parts[0] != "access":
            raise AuthenticationError("Not authenticated")
        return uuid.UUID(parts[1])

    def new_refresh_token(self):
        self._counter += 1
        return f"refresh-{self._counter}"

    def hash_refresh_token(self, token):
        return f"hash:{token}"


class FakeClock:
    """Relógio controlável: permite testar bloqueio e expiração sem esperar."""

    def __init__(self):
        self.now = datetime(2030, 1, 1, 12, 0, tzinfo=timezone.utc)

    def __call__(self):
        return self.now

    def advance(self, **kwargs):
        self.now += timedelta(**kwargs)


class InMemoryAuditLogRepository:
    def __init__(self):
        self.items: list[AuditLog] = []

    def add(self, log: AuditLog):
        self.items.append(log)

    def list(self, patient_id, actor_id, action, since, until, limit, offset):
        items = list(self.items)
        if patient_id is not None:
            items = [i for i in items if i.patient_id == patient_id]
        if actor_id is not None:
            items = [i for i in items if i.actor_id == actor_id]
        if action is not None:
            items = [i for i in items if i.action == action]
        if since is not None:
            items = [i for i in items if i.occurred_at >= since]
        if until is not None:
            items = [i for i in items if i.occurred_at <= until]
        items.sort(key=lambda i: i.occurred_at, reverse=True)
        return items[offset : offset + limit], len(items)


class FakeAuditRecorder:
    """Guarda as chamadas feitas, para o teste conferir o que foi auditado."""

    def __init__(self):
        self.calls: list[dict] = []

    def record(
        self,
        *,
        actor,
        action,
        resource_type,
        resource_id=None,
        patient_id=None,
        ip_address=None,
    ):
        self.calls.append(
            dict(
                actor=actor,
                action=action,
                resource_type=resource_type,
                resource_id=resource_id,
                patient_id=patient_id,
                ip_address=ip_address,
            )
        )


class InMemoryVaccineRepository:
    def __init__(self):
        self.items: dict[uuid.UUID, Vaccine] = {}

    def add(self, vaccine: Vaccine):
        self.items[vaccine.id] = vaccine

    def list_by_patient(self, patient_id, limit, offset):
        items = [v for v in self.items.values() if v.patient_id == patient_id]
        items.sort(key=lambda v: (v.applied_at, v.created_at), reverse=True)
        return items[offset : offset + limit], len(items)


class InMemoryPrescriptionRepository:
    def __init__(self):
        self.items: dict[uuid.UUID, Prescription] = {}

    def add(self, prescription: Prescription):
        self.items[prescription.id] = prescription

    def list_by_patient(self, patient_id, limit, offset):
        items = [p for p in self.items.values() if p.patient_id == patient_id]
        items.sort(key=lambda p: p.created_at, reverse=True)
        return items[offset : offset + limit], len(items)
