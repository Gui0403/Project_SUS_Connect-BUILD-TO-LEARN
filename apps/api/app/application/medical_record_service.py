"""Casos de uso de prontuário (UC11). Só o médico do atendimento escreve."""

import uuid

from app.application.actor import Actor
from app.application.ports import UnitOfWork
from app.domain.appointment import Appointment
from app.domain.errors import ConflictError, NotFoundError
from app.domain.medical_record import Addendum, MedicalRecord, MedicalRecordData
from app.domain.repositories import AppointmentRepository, MedicalRecordRepository


class MedicalRecordService:
    def __init__(
        self,
        appointments: AppointmentRepository,
        records: MedicalRecordRepository,
        uow: UnitOfWork,
    ):
        self._appointments = appointments
        self._records = records
        self._uow = uow

    def _appointment(self, appointment_id: uuid.UUID) -> Appointment:
        appointment = self._appointments.get(appointment_id)
        if appointment is None:
            raise NotFoundError("Appointment not found")
        return appointment

    def register(
        self, actor: Actor, appointment_id: uuid.UUID, data: MedicalRecordData
    ) -> MedicalRecord:
        appointment = self._appointment(appointment_id)
        appointment.ensure_owned_by(actor.doctor_id)
        appointment.ensure_accepts_medical_record()
        if self._records.exists_for_appointment(appointment.id):
            raise ConflictError(
                "Medical record already registered for this appointment"
            )

        record = MedicalRecord.register(appointment, data)
        self._records.add(record)
        self._uow.commit()
        return record

    def get_for_appointment(self, appointment_id: uuid.UUID) -> MedicalRecord:
        appointment = self._appointment(appointment_id)
        record = self._records.get_by_appointment(appointment.id)
        if record is None:
            raise NotFoundError("Medical record not found")
        return record

    def add_addendum(
        self, actor: Actor, record_id: uuid.UUID, text: str
    ) -> tuple[MedicalRecord, Addendum]:
        record = self._records.get(record_id)
        if record is None:
            raise NotFoundError("Medical record not found")
        appointment = self._appointment(record.appointment_id)
        appointment.ensure_owned_by(actor.doctor_id)

        addendum = record.add_addendum(actor.user_id, text)
        self._records.add_addendum(record.id, addendum)
        self._uow.commit()
        return record, addendum
