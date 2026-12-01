"""Regras do domínio de paciente: Python puro, sem banco, sem HTTP."""

from datetime import date

import pytest

from app.domain.errors import ConflictError, InvalidDataError
from app.domain.patient import Patient, PatientData, Sex
from tests.factories import valid_cpf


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


def test_register_creates_an_active_patient():
    patient = Patient.register(make_data())
    assert patient.active is True
    assert patient.id is not None


def test_register_normalizes_cpf_to_digits_only():
    cpf = valid_cpf()
    formatted = f"{cpf[:3]}.{cpf[3:6]}.{cpf[6:9]}-{cpf[9:]}"
    assert Patient.register(make_data(cpf=formatted)).cpf == cpf


def test_register_rejects_invalid_cpf():
    with pytest.raises(InvalidDataError):
        Patient.register(make_data(cpf="12345678900"))


def test_register_rejects_future_birth_date():
    with pytest.raises(InvalidDataError):
        Patient.register(make_data(birth_date=date(2999, 1, 1)))


def test_register_rejects_cns_with_wrong_length():
    with pytest.raises(InvalidDataError):
        Patient.register(make_data(cns="123"))


def test_register_rejects_blank_name():
    with pytest.raises(InvalidDataError):
        Patient.register(make_data(full_name="   "))


def test_update_changes_the_fields():
    cpf = valid_cpf()
    patient = Patient.register(make_data(cpf=cpf))
    patient.update(make_data(cpf=cpf, phone="67988887777"))
    assert patient.phone == "67988887777"


def test_update_cannot_change_cpf():
    patient = Patient.register(make_data())
    with pytest.raises(InvalidDataError):
        patient.update(make_data())  # outro CPF válido


def test_update_deactivated_patient_is_a_conflict():
    cpf = valid_cpf()
    patient = Patient.register(make_data(cpf=cpf))
    patient.deactivate()
    with pytest.raises(ConflictError):
        patient.update(make_data(cpf=cpf))


def test_deactivate_keeps_the_record():
    patient = Patient.register(make_data())
    patient.deactivate()
    assert patient.active is False
