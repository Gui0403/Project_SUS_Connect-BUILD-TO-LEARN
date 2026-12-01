"""Implementação do ExamRepository. Guarda só os metadados; o arquivo fica no FileStorage."""

import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.domain.exam import Exam
from app.infrastructure.database.models import Exam as ExamModel


def _to_entity(row: ExamModel) -> Exam:
    return Exam(
        id=row.id,
        patient_id=row.patient_id,
        appointment_id=row.appointment_id,
        name=row.name,
        performed_at=row.performed_at,
        file_name=row.file_name,
        content_type=row.content_type,
        size_bytes=row.size_bytes,
        sha256=row.sha256,
        storage_key=row.storage_key,
        uploaded_by=row.uploaded_by,
        created_at=row.created_at,
    )


class SqlAlchemyExamRepository:
    def __init__(self, session: Session):
        self._session = session

    def get(self, exam_id: uuid.UUID) -> Exam | None:
        row = self._session.get(ExamModel, exam_id)
        return _to_entity(row) if row is not None else None

    def add(self, exam: Exam) -> None:
        self._session.add(
            ExamModel(
                id=exam.id,
                patient_id=exam.patient_id,
                appointment_id=exam.appointment_id,
                name=exam.name,
                performed_at=exam.performed_at,
                file_name=exam.file_name,
                content_type=exam.content_type,
                size_bytes=exam.size_bytes,
                sha256=exam.sha256,
                storage_key=exam.storage_key,
                uploaded_by=exam.uploaded_by,
                created_at=exam.created_at,
            )
        )
        self._session.flush()

    def list_by_patient(
        self, patient_id: uuid.UUID, limit: int, offset: int
    ) -> tuple[list[Exam], int]:
        stmt = select(ExamModel).where(ExamModel.patient_id == patient_id)
        total = self._session.scalar(select(func.count()).select_from(stmt.subquery()))
        rows = self._session.scalars(
            stmt.order_by(
                ExamModel.performed_at.desc(), ExamModel.created_at.desc(), ExamModel.id
            )
            .limit(limit)
            .offset(offset)
        ).all()
        return [_to_entity(r) for r in rows], total
