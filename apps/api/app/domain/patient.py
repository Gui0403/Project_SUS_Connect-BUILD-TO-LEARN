"""Entidade Paciente e suas regras. Python puro: sem FastAPI, SQLAlchemy nem Pydantic."""

import enum
import uuid
from dataclasses import dataclass
from datetime import date, datetime, timezone

from app.domain.errors import ConflictError, InvalidDataError
from app.domain.validators import is_valid_cpf, only_digits


class Sex(str, enum.Enum):
    F = "F"
    M = "M"
    OTHER = "OTHER"


@dataclass(frozen=True)
class Address:
    street: str
    number: str
    district: str
    city: str
    state: str
    zip_code: str


@dataclass(frozen=True)
class PatientData:
    """Dados cadastrais que entram para cadastrar ou atualizar um paciente."""

    full_name: str
    cpf: str
    cns: str | None
    birth_date: date
    sex: Sex
    phone: str | None
    email: str | None
    address: Address | None


def _validated(data: PatientData) -> PatientData:
    """Aplica as regras do domínio e devolve os dados normalizados (CPF e CNS só com dígitos)."""
    full_name = data.full_name.strip()
    if not full_name:
        raise InvalidDataError("Full name is required")

    cpf = only_digits(data.cpf)
    if not is_valid_cpf(cpf):
        raise InvalidDataError("Invalid CPF")

    cns = None
    if data.cns is not None:
        cns = only_digits(data.cns)
        if len(cns) != 15:
            raise InvalidDataError("CNS must have 15 digits")

    if data.birth_date > datetime.now(timezone.utc).date():
        raise InvalidDataError("Birth date cannot be in the future")

    return PatientData(
        full_name=full_name,
        cpf=cpf,
        cns=cns,
        birth_date=data.birth_date,
        sex=data.sex,
        phone=data.phone,
        email=data.email,
        address=data.address,
    )


@dataclass
class Patient:
    id: uuid.UUID
    full_name: str
    cpf: str
    cns: str | None
    birth_date: date
    sex: Sex
    phone: str | None
    email: str | None
    address: Address | None
    active: bool = True

    @classmethod
    def register(cls, data: PatientData) -> "Patient":
        valid = _validated(data)
        return cls(
            id=uuid.uuid4(),
            full_name=valid.full_name,
            cpf=valid.cpf,
            cns=valid.cns,
            birth_date=valid.birth_date,
            sex=valid.sex,
            phone=valid.phone,
            email=valid.email,
            address=valid.address,
        )

    def ensure_activate(self) -> None:
        if not self.active:
            raise ConflictError("Patient is deactivated")

    def update(self, data: PatientData) -> None:
        self.ensure_activate()
        valid = _validated(data)
        if valid.cpf != self.cpf:
            raise InvalidDataError("CPF cannot be changed")
        self.full_name = valid.full_name
        self.cns = valid.cns
        self.birth_date = valid.birth_date
        self.sex = valid.sex
        self.phone = valid.phone
        self.email = valid.email
        self.address = valid.address

    def deactivate(self) -> None:
        self.active = False

    def reactivate(self) -> None:
        """Desfaz a desativação. O CPF nunca saiu da base, então continua reservado durante todo o período."""
        if self.active:
            raise ConflictError("Patient is already active")
        self.active = True
