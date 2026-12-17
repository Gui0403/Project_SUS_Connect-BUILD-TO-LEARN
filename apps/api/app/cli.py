"""Comandos de linha: `python -m app.cli create-admin`.

É uma raiz de composição, como o main.py: pode conhecer todas as camadas e ligá-las.
`create_user` também é usada pelos testes para criar contas sem passar pela API.
"""
import argparse
import sys
import uuid
from datetime import date

from app.application.doctor_service import DoctorService
from app.application.patient_service import PatientService
from app.application.user_service import UserService
from app.config import settings
from app.domain.doctor import DoctorData
from app.domain.patient import PatientData, Sex
from app.domain.user import Role, UserData, normalize_email
from app.infrastructure.database.doctor_repository import SqlAlchemyDoctorRepository
from app.infrastructure.database.patient_repository import SqlAlchemyPatientRepository
from app.infrastructure.database.session import SessionLocal
from app.infrastructure.database.unit_of_work import SqlAlchemyUnitOfWork
from app.infrastructure.database.user_repository import SqlAlchemyUserRepository
from app.infrastructure.security import Argon2PasswordHasher


def create_user(
    email: str,
    password: str,
    role: str,
    doctor_id=None,
    full_name: str | None = None,
    must_change_password: bool = False,
) -> str:
    role_value = Role(role)
    with SessionLocal() as db:
        service = UserService(
            SqlAlchemyUserRepository(db),
            SqlAlchemyDoctorRepository(db),
            Argon2PasswordHasher(),
            SqlAlchemyUnitOfWork(db),
        )
        user = service.create(
            UserData(
                email=email,
                password=password,
                full_name=full_name or f"System {role_value.value.title()}",
                role=role_value,
                doctor_id=uuid.UUID(str(doctor_id)) if doctor_id else None,
                must_change_password=must_change_password,
            )
        )
        return str(user.id)


def create_admin() -> int:
    email, password = settings.first_admin_email, settings.first_admin_password
    if not email or not password:
        print("Defina FIRST_ADMIN_EMAIL e FIRST_ADMIN_PASSWORD no .env", file=sys.stderr)
        return 1
    with SessionLocal() as db:
        if SqlAlchemyUserRepository(db).find_by_email(normalize_email(email)) is not None:
            print(f"Já existe um usuário com o e-mail {email}. Nada a fazer.")
            return 0
    create_user(email, password, "ADMIN", full_name="Administrador", must_change_password=True)
    print(f"ADMIN criado: {email} (troca de senha obrigatória no primeiro acesso)")
    return 0


# Dados FICTÍCIOS, só para desenvolvimento. A senha é pública de propósito: nunca use isto em produção.
DEMO_PASSWORD = "Demo-Senha-12345"
DEMO_DOCTOR = DoctorData("Dra. Ana Demo", "000001", "MS", "Clínica Geral")
DEMO_USERS = [
    ("medica@susconnect.local", "Dra. Ana Demo", Role.DOCTOR),
    ("recepcao@susconnect.local", "Carla Demo (Recepção)", Role.RECEPTIONIST),
]
DEMO_PATIENTS = [
    ("Maria das Dores (Demo)", "52998224725", date(1958, 3, 14), Sex.F),
    ("João Batista (Demo)", "11144477735", date(1972, 9, 2), Sex.M),
    ("Ana Clara (Demo)", "12345678909", date(2001, 12, 25), Sex.F),
]


def seed_demo() -> int:
    """Cria um médico, dois usuários (médica e recepção) e três pacientes fictícios. Pode rodar de novo."""
    if settings.app_env == "production":
        print("seed-demo recusado: APP_ENV=production", file=sys.stderr)
        return 1
    with SessionLocal() as db:
        uow = SqlAlchemyUnitOfWork(db)
        users, doctors, patients = SqlAlchemyUserRepository(db), SqlAlchemyDoctorRepository(db), SqlAlchemyPatientRepository(db)

        doctor = doctors.find_by_license(DEMO_DOCTOR.license_number, DEMO_DOCTOR.license_state)
        if doctor is None:
            doctor = DoctorService(doctors, uow).register(DEMO_DOCTOR)

        user_service = UserService(users, doctors, Argon2PasswordHasher(), uow)
        for email, name, role in DEMO_USERS:
            if users.find_by_email(email) is None:
                user_service.create(
                    UserData(
                        email=email,
                        password=DEMO_PASSWORD,
                        full_name=name,
                        role=role,
                        doctor_id=doctor.id if role == Role.DOCTOR else None,
                        must_change_password=False,
                    )
                )

        patient_service = PatientService(patients, uow)
        for name, cpf, birth_date, sex in DEMO_PATIENTS:
            if patients.find_by_cpf(cpf) is None:
                patient_service.register(PatientData(name, cpf, None, birth_date, sex, "67999990000", None, None))

    print("Dados de demonstração prontos:")
    for email, _, role in DEMO_USERS:
        print(f"  {role.value:<13} {email}  senha: {DEMO_PASSWORD}")
    print(f"  PACIENTES     {len(DEMO_PATIENTS)} fictícios")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    parser.add_argument("command", choices=["create-admin", "seed-demo"])
    args = parser.parse_args()
    if args.command == "create-admin":
        return create_admin()
    if args.command == "seed-demo":
        return seed_demo()
    return 1


if __name__ == "__main__":
    sys.exit(main())