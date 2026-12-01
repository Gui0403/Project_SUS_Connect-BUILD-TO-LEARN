import uuid

import pytest

from app.application.doctor_service import DoctorService
from app.domain.doctor import DoctorData
from app.domain.errors import ConflictError, InvalidDataError, NotFoundError
from tests.unit.fakes import FakeUnitOfWork, InMemoryDoctorRepository


def make_data(**overrides) -> DoctorData:
    values = dict(
        full_name="Dr. Teste",
        license_number="123456",
        license_state="ms",
        specialty="Clínica Geral",
    )
    values.update(overrides)
    return DoctorData(**values)


def make_service():
    repo, uow = InMemoryDoctorRepository(), FakeUnitOfWork()
    return DoctorService(repo, uow), repo, uow


def test_register_normalizes_the_state_and_commits():
    service, _, uow = make_service()
    doctor = service.register(make_data())
    assert doctor.license_state == "MS"
    assert doctor.active is True
    assert uow.commits == 1


def test_register_with_duplicate_license_is_a_conflict():
    service, _, _ = make_service()
    service.register(make_data())
    with pytest.raises(ConflictError):
        service.register(make_data())


def test_same_number_in_another_state_is_allowed():
    service, _, _ = make_service()
    service.register(make_data(license_state="MS"))
    assert service.register(make_data(license_state="SP")).license_state == "SP"


def test_register_rejects_invalid_state():
    service, _, _ = make_service()
    with pytest.raises(InvalidDataError):
        service.register(make_data(license_state="MSX"))


def test_get_unknown_doctor_raises_not_found():
    service, _, _ = make_service()
    with pytest.raises(NotFoundError):
        service.get(uuid.uuid4())


def test_deactivate_keeps_the_doctor_retrievable():
    service, _, _ = make_service()
    doctor = service.register(make_data())
    service.deactivate(doctor.id)
    assert service.get(doctor.id).active is False
