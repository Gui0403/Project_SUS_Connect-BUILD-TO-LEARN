"""Casos de uso de prescrição (só o médico do atendimento, e só em atendimento agendado)."""

import uuid

from app.application.actor import Actor
from app.application.ports import UnitOfWork
from app.domain.appointment import Appointment
from app.domain.errors import NotFoundError
from app.domain.prescription import Prescription, PrescriptionItemData
from app.domain.repositories import AppointmentRepository, PrescriptionRepository


class PrescriptionService:
    def __init__(
        self,
        prescriptions: PrescriptionRepository,
        appointments: AppointmentRepository,
        uow: UnitOfWork,
    ):
        self._prescriptions = prescriptions
        self._appointments = appointments
        self._uow = uow

    def _appointment(self, appointment_id: uuid.UUID) -> Appointment:
        appointment = self._appointments.get(appointment_id)
        if appointment is None:
            raise NotFoundError("Appointment not found")
        return appointment

    def issue(
        self,
        actor: Actor,
        appointment_id: uuid.UUID,
        items: list[PrescriptionItemData],
    ) -> Prescription:
        appointment = self._appointment(appointment_id)
        appointment.ensure_owned_by(actor.doctor_id)
        appointment.ensure_accepts_prescription()
        prescription = Prescription.issue(appointment, items)
        self._prescriptions.add(prescription)
        self._uow.commit()
        return prescription

    def list_for_patient(
        self, patient_id: uuid.UUID, limit: int, offset: int
    ) -> tuple[list[Prescription], int]:
        return self._prescriptions.list_by_patient(patient_id, limit, offset)
