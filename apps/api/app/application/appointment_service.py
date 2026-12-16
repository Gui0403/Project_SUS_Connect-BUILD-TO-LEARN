"""Casos de uso de atendimento (UC07 a UC10)."""

import uuid
from datetime import datetime

from app.application.actor import Actor
from app.application.ports import UnitOfWork
from app.domain.appointment import Appointment, AppointmentData, AppointmentStatus
from app.domain.errors import InvalidDataError, NotFoundError
from app.domain.repositories import (
    AppointmentRepository,
    DoctorRepository,
    MedicalRecordRepository,
    PatientRepository,
)


class AppointmentService:
    def __init__(
        self,
        appointments: AppointmentRepository,
        patients: PatientRepository,
        doctors: DoctorRepository,
        records: MedicalRecordRepository,
        uow: UnitOfWork,
    ):
        self._appointments = appointments
        self._patients = patients
        self._doctors = doctors
        self._records = records
        self._uow = uow

    def _active_patient(self, patient_id: uuid.UUID) -> None:
        patient = self._patients.get(patient_id)
        if patient is None:
            raise NotFoundError("Patient not found")
        patient.ensure_activate()

    def _active_doctor(self, doctor_id: uuid.UUID) -> None:
        doctor = self._doctors.get(doctor_id)
        if doctor is None:
            raise NotFoundError("Doctor not found")
        doctor.ensure_active()

    def schedule(self, data: AppointmentData) -> Appointment:
        self._active_patient(data.patient_id)
        self._active_doctor(data.doctor_id)
        appointment = Appointment.schedule(data)
        self._appointments.add(appointment)
        self._uow.commit()
        return appointment

    def get(self, appointment_id: uuid.UUID) -> Appointment:
        appointment = self._appointments.get(appointment_id)
        if appointment is None:
            raise NotFoundError("Appointment not found")
        return appointment

    def list(
        self,
        patient_id: uuid.UUID | None,
        doctor_id: uuid.UUID | None,
        status: AppointmentStatus | None,
        limit: int,
        offset: int,
        scheduled_from: datetime | None = None,
    ) -> tuple[list[Appointment], int]:
        if scheduled_from is not None and scheduled_from.tzinfo is None:
            raise InvalidDataError("scheduled_from must include a timezone")
        return self._appointments.list(
            patient_id, doctor_id, status, limit, offset, scheduled_from=scheduled_from
        )

    def update(self, appointment_id: uuid.UUID, data: AppointmentData) -> Appointment:
        appointment = self.get(appointment_id)
        appointment.ensure_can_be_updated()  # 409 vem antes de qualquer outra checagem
        if data.patient_id != appointment.patient_id:
            raise InvalidDataError("Patient cannot be changed")

        new_doctor_id = None
        if data.doctor_id != appointment.doctor_id:
            self._active_doctor(data.doctor_id)
            new_doctor_id = data.doctor_id

        appointment.update(data.scheduled_at, data.reason, new_doctor_id)
        self._appointments.save(appointment)
        self._uow.commit()
        return appointment

    def cancel(self, appointment_id: uuid.UUID) -> Appointment:
        appointment = self.get(appointment_id)
        appointment.cancel()
        self._appointments.save(appointment)
        self._uow.commit()
        return appointment

    def complete(self, actor: Actor, appointment_id: uuid.UUID) -> Appointment:
        appointment = self.get(appointment_id)
        has_record = self._records.exists_for_appointment(appointment.id)
        appointment.complete(actor.doctor_id, has_record)
        self._appointments.save(appointment)
        self._uow.commit()
        return appointment
