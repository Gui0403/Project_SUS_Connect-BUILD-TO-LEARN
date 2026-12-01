"""Comandos de linha: `python -m app.cli create-admin`.

É uma raiz de composição, como o main.py: pode conhecer todas as camadas e ligá-las.
`create_user` também é usada pelos testes para criar contas sem passar pela API.
"""

import argparse
import sys
import uuid

from app.application.user_service import UserService
from app.config import settings
from app.domain.user import Role, UserData, normalize_email
from app.infrastructure.database.doctor_repository import SqlAlchemyDoctorRepository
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
        print(
            "Defina FIRST_ADMIN_EMAIL e FIRST_ADMIN_PASSWORD no .env", file=sys.stderr
        )
        return 1
    with SessionLocal() as db:
        if (
            SqlAlchemyUserRepository(db).find_by_email(normalize_email(email))
            is not None
        ):
            print(f"Já existe um usuário com o e-mail {email}. Nada a fazer.")
            return 0
    create_user(
        email, password, "ADMIN", full_name="Administrador", must_change_password=True
    )
    print(f"ADMIN criado: {email} (troca de senha obrigatória no primeiro acesso)")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    parser.add_argument("command", choices=["create-admin"])
    args = parser.parse_args()
    if args.command == "create-admin":
        return create_admin()
    return 1


if __name__ == "__main__":
    sys.exit(main())
