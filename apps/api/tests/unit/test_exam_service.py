import hashlib
import uuid
from datetime import date, datetime, timezone

import pytest

from app.application.actor import Actor
from app.application.exam_service import ExamService
from app.domain.appointment import Appointment, AppointmentData
from app.domain.errors import (
    InvalidDataError,
    NotFoundError,
    PayloadTooLargeError,
    UnsupportedMediaError,
)
from app.domain.exam import MAX_EXAM_BYTES, safe_filename
from app.domain.patient import Patient, PatientData, Sex
from tests.factories import valid_cpf
from tests.unit.fakes import (
    FailingUnitOfWork,
    FakeUnitOfWork,
    InMemoryAppointmentRepository,
    InMemoryExamRepository,
    InMemoryFileStorage,
    InMemoryPatientRepository,
)

PDF = b"%PDF-1.4 conteudo ficticio de exame"


class World:
    def __init__(self, uow=None):
        self.exams = InMemoryExamRepository()
        self.patients = InMemoryPatientRepository()
        self.appointments = InMemoryAppointmentRepository()
        self.storage = InMemoryFileStorage()
        self.uow = uow or FakeUnitOfWork()
        self.service = ExamService(
            self.exams, self.patients, self.appointments, self.storage, self.uow
        )
        self.actor = Actor(user_id=uuid.uuid4(), doctor_id=None)
        self.patient = Patient.register(
            PatientData(
                "Maria Teste",
                valid_cpf(),
                None,
                date(1985, 4, 12),
                Sex.F,
                None,
                None,
                None,
            )
        )
        self.patients.add(self.patient)

    def attach(self, **overrides):
        values = dict(
            patient_id=self.patient.id,
            appointment_id=None,
            name="Hemograma completo",
            performed_at=date(2026, 11, 1),
            file_name="hemograma.pdf",
            content_type="application/pdf",
            data=PDF,
        )
        values.update(overrides)
        return self.service.attach(self.actor, **values)


def test_attach_stores_the_file_and_the_metadata():
    w = World()
    exam = w.attach()
    assert w.storage.read(exam.storage_key) == PDF
    assert exam.sha256 == hashlib.sha256(PDF).hexdigest()
    assert exam.size_bytes == len(PDF)
    assert exam.file_name == "hemograma.pdf"
    assert exam.uploaded_by == w.actor.user_id
    assert w.uow.commits == 1


def test_storage_key_is_generated_and_never_comes_from_the_client():
    w = World()
    exam = w.attach(file_name="../../etc/passwd")
    assert exam.file_name == "passwd"
    assert exam.storage_key == exam.id.hex


def test_attach_to_unknown_patient_is_not_found():
    w = World()
    with pytest.raises(NotFoundError):
        w.attach(patient_id=uuid.uuid4())
    assert w.storage.files == {}


def test_unsupported_declared_type_is_rejected():
    w = World()
    with pytest.raises(UnsupportedMediaError):
        w.attach(content_type="application/x-msdownload", data=b"MZ...")
    assert w.storage.files == {}


def test_too_large_file_is_rejected_before_the_signature_check():
    w = World()
    with pytest.raises(
        PayloadTooLargeError
    ):  # 413, e não 415, mesmo sem assinatura de PDF
        w.attach(data=b"0" * (MAX_EXAM_BYTES + 1))


def test_content_that_does_not_match_the_declared_type_is_rejected():
    w = World()
    with pytest.raises(UnsupportedMediaError):
        w.attach(content_type="application/pdf", data=b"isto nao e um pdf")


def test_png_and_jpeg_signatures_are_accepted():
    w = World()
    w.attach(content_type="image/png", file_name="a.png", data=b"\x89PNG\r\n\x1a\n....")
    w.attach(content_type="image/jpeg", file_name="a.jpg", data=b"\xff\xd8\xff\xe0....")
    assert len(w.exams.items) == 2


def test_appointment_of_another_patient_is_rejected():
    w = World()
    appointment = Appointment.schedule(
        AppointmentData(
            uuid.uuid4(),
            uuid.uuid4(),
            datetime(2030, 1, 15, tzinfo=timezone.utc),
            "Consulta",
        )
    )
    w.appointments.add(appointment)
    with pytest.raises(InvalidDataError):
        w.attach(appointment_id=appointment.id)


def test_unknown_appointment_is_not_found():
    w = World()
    with pytest.raises(NotFoundError):
        w.attach(appointment_id=uuid.uuid4())


def test_no_orphan_file_is_left_when_the_database_fails():
    w = World(uow=FailingUnitOfWork())
    with pytest.raises(RuntimeError):
        w.attach()
    assert w.storage.files == {}
    assert w.uow.rollbacks == 1


def test_download_returns_the_original_bytes():
    w = World()
    exam = w.attach()
    found, content = w.service.download(exam.id)
    assert found.id == exam.id and content == PDF


def test_download_when_the_file_is_missing_is_not_found():
    w = World()
    exam = w.attach()
    w.storage.delete(exam.storage_key)
    with pytest.raises(NotFoundError):
        w.service.download(exam.id)


def test_get_unknown_exam_is_not_found():
    w = World()
    with pytest.raises(NotFoundError):
        w.service.get(uuid.uuid4())


def test_list_for_patient_and_unknown_patient():
    w = World()
    exam = w.attach()
    items, total = w.service.list_for_patient(w.patient.id, limit=10, offset=0)
    assert total == 1 and items[0].id == exam.id
    with pytest.raises(NotFoundError):
        w.service.list_for_patient(uuid.uuid4(), limit=10, offset=0)


def test_safe_filename_blocks_paths_quotes_and_non_ascii():
    assert safe_filename("hemograma.pdf") == "hemograma.pdf"
    assert safe_filename("../../etc/passwd") == "passwd"
    assert safe_filename('a"b\r\nc.pdf') == "a_b__c.pdf"
    assert safe_filename("ração.pdf") == "ra__o.pdf"
    assert safe_filename(None) == "exam" and safe_filename("...") == "exam"
