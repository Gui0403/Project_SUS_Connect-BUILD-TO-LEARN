import uuid

import pytest

from app.application.user_service import UserService
from app.domain.doctor import Doctor, DoctorData
from app.domain.errors import ConflictError, InvalidDataError, NotFoundError
from app.domain.user import Role, UserData
from tests.unit.fakes import (
    FakePasswordHasher,
    FakeUnitOfWork,
    InMemoryDoctorRepository,
    InMemoryUserRepository,
)

PASSWORD = "Str0ng-Test-Pass!"


class World:
    def __init__(self):
        self.users = InMemoryUserRepository()
        self.doctors = InMemoryDoctorRepository()
        self.hasher = FakePasswordHasher()
        self.uow = FakeUnitOfWork()
        self.service = UserService(self.users, self.doctors, self.hasher, self.uow)

    def doctor(self) -> Doctor:
        doctor = Doctor.register(
            DoctorData(
                "Dr. Teste", str(uuid.uuid4().int % 10**6), "MS", "Clínica Geral"
            )
        )
        self.doctors.add(doctor)
        return doctor

    def data(self, **overrides) -> UserData:
        values = dict(
            email="maria@test.local",
            password=PASSWORD,
            full_name="Maria",
            role=Role.RECEPTIONIST,
        )
        values.update(overrides)
        return UserData(**values)


def test_create_hashes_the_password_and_requires_the_first_change():
    w = World()
    user = w.service.create(w.data())
    assert user.password_hash == w.hasher.hash(PASSWORD)
    assert user.must_change_password is True
    assert w.uow.commits == 1


def test_create_normalizes_the_email():
    w = World()
    assert (
        w.service.create(w.data(email="  Maria@Test.Local ")).email
        == "maria@test.local"
    )


def test_create_with_duplicate_email_is_a_conflict():
    w = World()
    w.service.create(w.data())
    with pytest.raises(ConflictError):
        w.service.create(w.data(email="MARIA@test.local"))


def test_create_with_weak_password_is_rejected_before_anything_else():
    w = World()
    with pytest.raises(InvalidDataError):
        w.service.create(w.data(password="curta"))
    assert w.users.items == {}


def test_create_doctor_user_without_link_is_rejected():
    w = World()
    with pytest.raises(InvalidDataError):
        w.service.create(w.data(role=Role.DOCTOR))


def test_create_doctor_user_with_unknown_doctor_is_not_found():
    w = World()
    with pytest.raises(NotFoundError):
        w.service.create(w.data(role=Role.DOCTOR, doctor_id=uuid.uuid4()))


def test_create_doctor_user_linked_to_an_existing_doctor():
    w = World()
    doctor = w.doctor()
    user = w.service.create(w.data(role=Role.DOCTOR, doctor_id=doctor.id))
    assert user.doctor_id == doctor.id


def test_the_same_doctor_cannot_be_linked_to_two_users():
    w = World()
    doctor = w.doctor()
    w.service.create(
        w.data(email="a@test.local", role=Role.DOCTOR, doctor_id=doctor.id)
    )
    with pytest.raises(ConflictError):
        w.service.create(
            w.data(email="b@test.local", role=Role.DOCTOR, doctor_id=doctor.id)
        )


def test_validation_does_not_waste_a_password_hash():
    w = World()
    with pytest.raises(InvalidDataError):
        w.service.create(w.data(password="curta"))
    assert w.hasher.burns == 0 and w.users.items == {}
