"""Casos de uso de exames (UC13, UC14)."""

import datetime as dt
import uuid

from app.application.actor import Actor
from app.application.ports import FileStorage, UnitOfWork
from app.domain.errors import InvalidDataError, NotFoundError
from app.domain.exam import Exam, validate_exam_file
from app.domain.repositories import (
    AppointmentRepository,
    ExamRepository,
    PatientRepository,
)


class ExamService:
    def __init__(
        self,
        exams: ExamRepository,
        patients: PatientRepository,
        appointments: AppointmentRepository,
        storage: FileStorage,
        uow: UnitOfWork,
    ):
        self._exams = exams
        self._patients = patients
        self._appointments = appointments
        self._storage = storage
        self._uow = uow

    def attach(
        self,
        actor: Actor,
        *,
        patient_id: uuid.UUID,
        appointment_id: uuid.UUID | None,
        name: str,
        performed_at: dt.date,
        file_name: str | None,
        content_type: str | None,
        data: bytes,
    ) -> Exam:
        if self._patients.get(patient_id) is None:
            raise NotFoundError("Patient not found")
        if appointment_id is not None:
            appointment = self._appointments.get(appointment_id)
            if appointment is None:
                raise NotFoundError("Appointment not found")
            if appointment.patient_id != patient_id:
                raise InvalidDataError("Appointment belongs to another patient")

        declared_type = validate_exam_file(content_type, data)  # 415, 413, 415
        exam = Exam.attach(
            patient_id=patient_id,
            appointment_id=appointment_id,
            name=name,
            performed_at=performed_at,
            file_name=file_name,
            content_type=declared_type,
            data=data,
            uploaded_by=actor.user_id,
        )

        # Arquivo primeiro, metadados depois. Se o banco falhar, não deixa arquivo órfão.
        self._storage.save(exam.storage_key, data)
        try:
            self._exams.add(exam)
            self._uow.commit()
        except Exception:
            self._uow.rollback()
            self._storage.delete(exam.storage_key)
            raise
        return exam

    def get(self, exam_id: uuid.UUID) -> Exam:
        exam = self._exams.get(exam_id)
        if exam is None:
            raise NotFoundError("Exam not found")
        return exam

    def download(self, exam_id: uuid.UUID) -> tuple[Exam, bytes]:
        exam = self.get(exam_id)
        try:
            return exam, self._storage.read(exam.storage_key)
        except FileNotFoundError:
            raise NotFoundError("Exam file not found")

    def list_for_patient(
        self, patient_id: uuid.UUID, limit: int, offset: int
    ) -> tuple[list[Exam], int]:
        if self._patients.get(patient_id) is None:
            raise NotFoundError("Patient not found")
        return self._exams.list_by_patient(patient_id, limit, offset)
