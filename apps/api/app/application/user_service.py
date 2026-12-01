"""Casos de uso de usuários (UC22). Só o ADMIN cria; essa regra de papel fica na borda (api)."""

from app.application.ports import PasswordHasher, UnitOfWork
from app.domain.errors import ConflictError, NotFoundError
from app.domain.repositories import DoctorRepository, UserRepository
from app.domain.user import (
    User,
    UserData,
    ensure_role_link,
    normalize_email,
    validate_password,
)


class UserService:
    def __init__(
        self,
        users: UserRepository,
        doctors: DoctorRepository,
        hasher: PasswordHasher,
        uow: UnitOfWork,
    ):
        self._users = users
        self._doctors = doctors
        self._hasher = hasher
        self._uow = uow

    def create(self, data: UserData) -> User:
        email = normalize_email(data.email)
        # Regras baratas primeiro (422), depois o que exige consulta (409, 404), e só no fim o hash caro.
        validate_password(data.password, email)
        ensure_role_link(data.role, data.doctor_id)

        if self._users.find_by_email(email) is not None:
            raise ConflictError("Email already registered")
        if data.doctor_id is not None and self._doctors.get(data.doctor_id) is None:
            raise NotFoundError("Doctor not found")

        user = User.create(
            email=email,
            password_hash=self._hasher.hash(data.password),
            full_name=data.full_name,
            role=data.role,
            doctor_id=data.doctor_id,
            must_change_password=data.must_change_password,
        )
        self._users.add(user)
        self._uow.commit()
        return user
