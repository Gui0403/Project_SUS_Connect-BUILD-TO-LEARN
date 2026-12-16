"""Casos de uso de paciente testados com repositório em memória: nenhum banco envolvido."""

import uuid
from datetime import date

import pytest

from app.application.patient_service import PatientService
from app.domain.errors import ConflictError, InvalidDataError, NotFoundError
from app.domain.patient import PatientData, Sex
from tests.factories import valid_cpf
from tests.unit.fakes import FakeUnitOfWork, InMemoryPatientRepository


def make_data(**overrides) -> PatientData:
    values = dict(
        full_name="Maria Teste",
        cpf=valid_cpf(),
        cns=None,
        birth_date=date(1985, 4, 12),
        sex=Sex.F,
        phone=None,
        email=None,
        address=None,
    )
    values.update(overrides)
    return PatientData(**values)


def make_service():
    repo, uow = InMemoryPatientRepository(), FakeUnitOfWork()
    return PatientService(repo, uow), repo, uow


def test_register_persists_the_patient_and_commits_once():
    service, repo, uow = make_service()
    patient = service.register(make_data())
    assert repo.get(patient.id) is patient
    assert uow.commits == 1


def test_register_with_duplicate_cpf_is_a_conflict_and_does_not_commit():
    service, _, uow = make_service()
    data = make_data()
    service.register(data)
    with pytest.raises(ConflictError):
        service.register(make_data(cpf=data.cpf))
    assert uow.commits == 1


def test_register_with_invalid_data_does_not_touch_the_repository():
    service, repo, uow = make_service()
    with pytest.raises(InvalidDataError):
        service.register(make_data(cpf="12345678900"))
    assert repo.items == {}
    assert uow.commits == 0


def test_get_unknown_patient_raises_not_found():
    service, _, _ = make_service()
    with pytest.raises(NotFoundError):
        service.get(uuid.uuid4())


def test_update_unknown_patient_raises_not_found():
    service, _, _ = make_service()
    with pytest.raises(NotFoundError):
        service.update(uuid.uuid4(), make_data())


def test_update_changes_and_commits():
    service, _, uow = make_service()
    data = make_data()
    patient = service.register(data)
    updated = service.update(patient.id, make_data(cpf=data.cpf, phone="67988887777"))
    assert updated.phone == "67988887777"
    assert uow.commits == 2


def test_deactivate_keeps_the_patient_retrievable():
    service, _, uow = make_service()
    patient = service.register(make_data())
    service.deactivate(patient.id)
    assert service.get(patient.id).active is False
    assert uow.commits == 2


def test_cpf_stays_reserved_after_deactivation():
    service, _, _ = make_service()
    data = make_data()
    patient = service.register(data)
    service.deactivate(patient.id)
    with pytest.raises(ConflictError):
        service.register(make_data(cpf=data.cpf))


def test_search_by_name_and_pagination():
    service, _, _ = make_service()
    for name in ("Ana Souza", "Bruno Lima", "Ana Costa"):
        service.register(make_data(full_name=name, cpf=valid_cpf()))
    found, total = service.search("ana", limit=1, offset=0)
    assert total == 2
    assert [p.full_name for p in found] == ["Ana Costa"]


def test_search_by_cpf():
    service, _, _ = make_service()
    data = make_data()
    patient = service.register(data)
    service.register(make_data())
    found, total = service.search(data.cpf, limit=10, offset=0)
    assert total == 1 and found[0].id == patient.id


def test_reactivate_makes_a_deactivated_patient_active_again():
    service, repo, uow = make_service()
    patient = service.register(make_data())
    service.deactivate(patient.id)
    service.reactivate(patient.id)
    assert repo.get(patient.id).active is True
    assert uow.commits == 3  # cadastro, desativação, reativação


def test_reactivating_an_active_patient_conflicts():
    service, _, _ = make_service()
    patient = service.register(make_data())
    with pytest.raises(ConflictError):
        service.reactivate(patient.id)


def test_reactivating_an_unknown_patient_is_not_found():
    service, _, _ = make_service()
    with pytest.raises(NotFoundError):
        service.reactivate(uuid.uuid4())


def test_search_can_list_only_active_patients():
    service, _, _ = make_service()
    active = service.register(make_data(full_name="Ana Ativa", cpf=valid_cpf()))
    inactive = service.register(make_data(full_name="Bruno Inativo", cpf=valid_cpf()))
    service.deactivate(inactive.id)
    found, total = service.search(None, limit=10, offset=0, active=True)
    assert total == 1 and found[0].id == active.id


def test_search_can_list_only_inactive_patients():
    service, _, _ = make_service()
    service.register(make_data(full_name="Ana Ativa", cpf=valid_cpf()))
    inactive = service.register(make_data(full_name="Bruno Inativo", cpf=valid_cpf()))
    service.deactivate(inactive.id)
    found, total = service.search(None, limit=10, offset=0, active=False)
    assert total == 1 and found[0].id == inactive.id
