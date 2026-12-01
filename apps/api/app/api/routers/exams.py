import uuid
from dataclasses import asdict
from datetime import date

from fastapi import APIRouter, Depends, File, Form, Response, UploadFile

from app.api.audit import RequestAudit, get_request_audit
from app.api.deps import require_roles
from app.api.pagination import Page, PageParams
from app.api.schemas import ExamOut
from app.api.services import actor_of, get_exam_service
from app.application.exam_service import ExamService
from app.domain.exam import MAX_EXAM_BYTES, Exam
from app.domain.user import Role, User

router = APIRouter(tags=["exams"])

attach_roles = require_roles(Role.DOCTOR, Role.RECEPTIONIST)
view_roles = require_roles(Role.DOCTOR)


def _out(exam: Exam) -> ExamOut:
    return ExamOut.model_validate(
        asdict(exam)
    )  # storage_key não está em ExamOut: não vaza


@router.post("/exams", response_model=ExamOut, status_code=201)
def attach_exam(
    patient_id: uuid.UUID = Form(...),
    name: str = Form(..., min_length=1, max_length=200),
    performed_at: date = Form(...),
    appointment_id: uuid.UUID | None = Form(None),
    file: UploadFile = File(...),
    user: User = Depends(attach_roles),
    service: ExamService = Depends(get_exam_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    data = file.file.read(
        MAX_EXAM_BYTES + 1
    )  # 1 byte a mais só para o domínio detectar o excesso
    exam = service.attach(
        actor_of(user),
        patient_id=patient_id,
        appointment_id=appointment_id,
        name=name,
        performed_at=performed_at,
        file_name=file.filename,
        content_type=file.content_type,
        data=data,
    )
    audit.created(user, "Exam", exam.id, patient_id=exam.patient_id)
    return _out(exam)


@router.get("/exams/{exam_id}", response_model=ExamOut)
def get_exam(
    exam_id: uuid.UUID,
    user: User = Depends(view_roles),
    service: ExamService = Depends(get_exam_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    exam = service.get(exam_id)
    audit.read(user, "Exam", exam.id, patient_id=exam.patient_id)
    return _out(exam)


@router.get("/exams/{exam_id}/file")
def download_exam_file(
    exam_id: uuid.UUID,
    user: User = Depends(view_roles),
    service: ExamService = Depends(get_exam_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    exam, content = service.download(exam_id)
    audit.read(
        user, "ExamFile", exam.id, patient_id=exam.patient_id
    )  # o arquivo em si é um acesso à parte
    return Response(
        content=content,
        media_type=exam.content_type,
        headers={"Content-Disposition": f'attachment; filename="{exam.file_name}"'},
    )


@router.get("/patients/{patient_id}/exams", response_model=Page[ExamOut])
def list_patient_exams(
    patient_id: uuid.UUID,
    page: PageParams = Depends(),
    user: User = Depends(view_roles),
    service: ExamService = Depends(get_exam_service),
    audit: RequestAudit = Depends(get_request_audit),
):
    exams, total = service.list_for_patient(patient_id, page.limit, page.offset)
    audit.read(
        user, "Exam", None, patient_id=patient_id
    )  # consultar a lista já é acessar o paciente
    return Page[ExamOut](
        items=[_out(e) for e in exams],
        total=total,
        limit=page.limit,
        offset=page.offset,
    )
