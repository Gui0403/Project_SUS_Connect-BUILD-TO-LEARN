"use server";

import { redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import { localInputToUtcIso } from "@/lib/datetime";
import type { Appointment, MedicalRecord } from "@/lib/types";
import { isUuid } from "@/lib/uuid";
import { readPrescriptionItems } from "@/lib/prescription-form";
import type { Prescription } from "@/lib/types";

function field(data: FormData, key: string): string {
  return String(data.get(key) ?? "").trim();
}

/** Volta para a tela de origem com a mensagem. Usa redirect (que lança erro por dentro): nunca dentro de try. */
function fail(path: string, message: string): never {
  redirect(`${path}?erro=${encodeURIComponent(message)}`);
}

/** Chamada à API: a recusa de uma regra (ex.: atendimento já concluído) volta para a tela de origem. */
async function call<T>(errorPath: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof ApiError) fail(errorPath, error.message);
    throw error; // inclusive o redirect de sessão expirada
  }
}

function appointmentBody(data: FormData, errorPath: string) {
  const patientId = field(data, "patient_id");
  const doctorId = field(data, "doctor_id");
  const scheduledAt = localInputToUtcIso(field(data, "scheduled_at"));
  const reason = field(data, "reason");
  if (!isUuid(patientId) || !isUuid(doctorId)) fail(errorPath, "Escolha o paciente e o profissional.");
  if (!scheduledAt) fail(errorPath, "Informe a data e a hora do atendimento.");
  if (!reason) fail(errorPath, "Informe o motivo.");
  return { patient_id: patientId, doctor_id: doctorId, scheduled_at: scheduledAt, reason };
}

export async function scheduleAppointmentAction(formData: FormData): Promise<void> {
  const errorPath = `/atendimentos/novo?patient_id=${field(formData, "patient_id")}`;
  const body = appointmentBody(formData, errorPath);
  const created = await call(errorPath, () =>
    apiFetch<Appointment>("/appointments", { method: "POST", json: body }),
  );
  redirect(`/atendimentos/${created.id}`);
}

export async function updateAppointmentAction(appointmentId: string, formData: FormData): Promise<void> {
  if (!isUuid(appointmentId)) redirect("/atendimentos");
  const errorPath = `/atendimentos/${appointmentId}/editar`;
  const body = appointmentBody(formData, errorPath);
  await call(errorPath, () =>
    apiFetch<Appointment>(`/appointments/${appointmentId}`, { method: "PUT", json: body }),
  );
  redirect(`/atendimentos/${appointmentId}`);
}

export async function cancelAppointmentAction(appointmentId: string): Promise<void> {
  if (!isUuid(appointmentId)) redirect("/atendimentos");
  const path = `/atendimentos/${appointmentId}`;
  await call(path, () => apiFetch<Appointment>(`/appointments/${appointmentId}/cancel`, { method: "POST" }));
  redirect(path);
}

export async function completeAppointmentAction(appointmentId: string): Promise<void> {
  if (!isUuid(appointmentId)) redirect("/atendimentos");
  const path = `/atendimentos/${appointmentId}`;
  await call(path, () => apiFetch<Appointment>(`/appointments/${appointmentId}/complete`, { method: "POST" }));
  redirect(path);
}

export async function registerRecordAction(appointmentId: string, formData: FormData): Promise<void> {
  if (!isUuid(appointmentId)) redirect("/atendimentos");
  const errorPath = `/atendimentos/${appointmentId}/prontuario`;
  const body = {
    anamnesis: field(formData, "anamnesis"),
    diagnosis: field(formData, "diagnosis"),
    cid10_code: field(formData, "cid10_code") || null,
    conduct: field(formData, "conduct"),
  };
  if (!body.anamnesis || !body.diagnosis || !body.conduct) {
    fail(errorPath, "Anamnese, diagnóstico e conduta são obrigatórios.");
  }
  await call(errorPath, () =>
    apiFetch<MedicalRecord>(`/appointments/${appointmentId}/medical-record`, { method: "POST", json: body }),
  );
  redirect(errorPath);
}

export async function addAddendumAction(appointmentId: string, recordId: string, formData: FormData): Promise<void> {
  if (!isUuid(appointmentId) || !isUuid(recordId)) redirect("/atendimentos");
  const errorPath = `/atendimentos/${appointmentId}/prontuario`;
  const text = field(formData, "text");
  if (!text) fail(errorPath, "Escreva o texto do adendo.");
  await call(errorPath, () =>
    apiFetch(`/medical-records/${recordId}/addenda`, { method: "POST", json: { text } }),
  );
  redirect(errorPath);
}

export async function issuePrescriptionAction(appointmentId: string, formData: FormData): Promise<void> {
  if (!isUuid(appointmentId)) redirect("/atendimentos");
  const path = `/atendimentos/${appointmentId}/prescricao`;
  const { items, error } = readPrescriptionItems((key) => String(formData.get(key) ?? ""));
  if (error) fail(path, error);
  await call(path, () =>
    apiFetch<Prescription>(`/appointments/${appointmentId}/prescriptions`, { method: "POST", json: { items } }),
  );
  redirect(`/atendimentos/${appointmentId}`);
}
