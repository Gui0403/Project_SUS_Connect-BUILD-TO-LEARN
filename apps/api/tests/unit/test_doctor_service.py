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


def test_register_rejects_a_license_with_state_or_slash():
    service, _, _ = make_service()
    with pytest.raises(InvalidDataError):
        service.register(make_data(license_number="123456 / MS"))


def test_update_changes_the_fields_and_commits():
    service, _, uow = make_service()
    doctor = service.register(make_data())
    service.update(doctor.id, make_data(full_name="Dra. Ana", specialty="Pediatria"))
    updated = service.get(doctor.id)
    assert updated.full_name == "Dra. Ana" and updated.specialty == "Pediatria"
    assert uow.commits == 2


def test_update_keeping_the_same_license_is_not_a_conflict():
    service, _, _ = make_service()
    doctor = service.register(make_data())
    updated = service.update(doctor.id, make_data(full_name="Outro Nome"))
    assert updated.license_number == "123456"


def test_update_to_a_license_used_by_another_doctor_conflicts():
    service, _, _ = make_service()
    service.register(make_data(license_number="111111"))
    doctor = service.register(make_data(license_number="222222"))
    with pytest.raises(ConflictError):
        service.update(doctor.id, make_data(license_number="111111"))


def test_invalid_update_does_not_touch_the_doctor():
    service, _, uow = make_service()
    doctor = service.register(make_data())
    commits = uow.commits
    with pytest.raises(InvalidDataError):
        service.update(doctor.id, make_data(license_number="123456 / MS"))
    assert service.get(doctor.id).license_number == "123456"
    assert uow.commits == commits


def test_update_unknown_doctor_is_not_found():
    service, _, _ = make_service()
    with pytest.raises(NotFoundError):
        service.update(uuid.uuid4(), make_data())
