"""Monta os services de cada requisição, ligando casos de uso e infraestrutura.

É a ÚNICA peça da camada api autorizada a importar app.infrastructure (o teste de arquitetura vigia isso).
"""

from fastapi import Depends
from sqlalchemy.orm import Session

from app.application.actor import Actor
from app.application.appointment_service import AppointmentService
from app.application.audit_service import AuditService
from app.application.auth_service import AuthService
from app.application.dashboard_service import DashboardService
from app.application.doctor_service import DoctorService
from app.application.exam_service import ExamService
from app.application.medical_record_service import MedicalRecordService
from app.application.patient_service import PatientService
from app.application.ports import FileStorage
from app.application.prescription_service import PrescriptionService
from app.application.vaccine_service import VaccineService
from app.application.user_admin_service import UserAdminService
from app.application.user_service import UserService
from app.domain.user import User
from app.infrastructure.database.appointment_repository import (
    SqlAlchemyAppointmentRepository,
)
from app.infrastructure.database.audit_log_repository import (
    SqlAlchemyAuditLogRepository,
)
from app.infrastructure.database.doctor_repository import SqlAlchemyDoctorRepository
from app.infrastructure.database.exam_repository import SqlAlchemyExamRepository
from app.infrastructure.database.medical_record_repository import (
    SqlAlchemyMedicalRecordRepository,
)
from app.infrastructure.database.patient_repository import SqlAlchemyPatientRepository
from app.infrastructure.database.prescription_repository import (
    SqlAlchemyPrescriptionRepository,
)
from app.infrastructure.database.vaccine_repository import SqlAlchemyVaccineRepository
from app.infrastructure.database.refresh_token_repository import (
    SqlAlchemyRefreshTokenRepository,
)
from app.infrastructure.database.session import get_db
from app.infrastructure.database.unit_of_work import SqlAlchemyUnitOfWork
from app.infrastructure.database.user_repository import SqlAlchemyUserRepository
from app.infrastructure.security import Argon2PasswordHasher, JwtTokenService
from app.infrastructure.storage import get_storage


def actor_of(user: User) -> Actor:
    """Resume o usuário autenticado no que os casos de uso (e a auditoria) precisam saber."""
    return Actor(user_id=user.id, doctor_id=user.doctor_id, role=user.role)


def get_audit_service(db: Session = Depends(get_db)) -> AuditService:
    return AuditService(SqlAlchemyAuditLogRepository(db), SqlAlchemyUnitOfWork(db))


def get_patient_service(db: Session = Depends(get_db)) -> PatientService:
    return PatientService(SqlAlchemyPatientRepository(db), SqlAlchemyUnitOfWork(db))


def get_doctor_service(db: Session = Depends(get_db)) -> DoctorService:
    return DoctorService(SqlAlchemyDoctorRepository(db), SqlAlchemyUnitOfWork(db))


def get_appointment_service(db: Session = Depends(get_db)) -> AppointmentService:
    return AppointmentService(
        SqlAlchemyAppointmentRepository(db),
        SqlAlchemyPatientRepository(db),
        SqlAlchemyDoctorRepository(db),
        SqlAlchemyMedicalRecordRepository(db),
        SqlAlchemyUnitOfWork(db),
    )


def get_medical_record_service(db: Session = Depends(get_db)) -> MedicalRecordService:
    return MedicalRecordService(
        SqlAlchemyAppointmentRepository(db),
        SqlAlchemyMedicalRecordRepository(db),
        SqlAlchemyUnitOfWork(db),
    )


def get_exam_service(
    db: Session = Depends(get_db), storage: FileStorage = Depends(get_storage)
) -> ExamService:
    return ExamService(
        SqlAlchemyExamRepository(db),
        SqlAlchemyPatientRepository(db),
        SqlAlchemyAppointmentRepository(db),
        storage,
        SqlAlchemyUnitOfWork(db),
    )


def get_vaccine_service(db: Session = Depends(get_db)) -> VaccineService:
    return VaccineService(
        SqlAlchemyVaccineRepository(db),
        SqlAlchemyPatientRepository(db),
        SqlAlchemyUnitOfWork(db),
    )


def get_prescription_service(db: Session = Depends(get_db)) -> PrescriptionService:
    return PrescriptionService(
        SqlAlchemyPrescriptionRepository(db),
        SqlAlchemyAppointmentRepository(db),
        SqlAlchemyUnitOfWork(db),
    )


def get_dashboard_service(db: Session = Depends(get_db)) -> DashboardService:
    return DashboardService(SqlAlchemyPatientRepository(db), SqlAlchemyAppointmentRepository(db))


def get_auth_service(db: Session = Depends(get_db)) -> AuthService:
    return AuthService(
        SqlAlchemyUserRepository(db),
        SqlAlchemyRefreshTokenRepository(db),
        Argon2PasswordHasher(),
        JwtTokenService(),
        SqlAlchemyUnitOfWork(db),
        audit=AuditService(SqlAlchemyAuditLogRepository(db), SqlAlchemyUnitOfWork(db)),
    )


def get_user_service(db: Session = Depends(get_db)) -> UserService:
    return UserService(
        SqlAlchemyUserRepository(db),
        SqlAlchemyDoctorRepository(db),
        Argon2PasswordHasher(),
        SqlAlchemyUnitOfWork(db),
    )


def get_user_admin_service(db: Session = Depends(get_db)) -> UserAdminService:
    return UserAdminService(
        SqlAlchemyUserRepository(db),
        SqlAlchemyRefreshTokenRepository(db),
        Argon2PasswordHasher(),
        SqlAlchemyUnitOfWork(db),
    )
