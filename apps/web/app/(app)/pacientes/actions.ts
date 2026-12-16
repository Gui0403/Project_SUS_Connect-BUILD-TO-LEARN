"use server";

import { redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import { buildPatientPayload, emptyPatientForm, fieldForMessage, type PatientFieldName, type PatientForm } from "@/lib/patient-form";
import type { Patient } from "@/lib/types";
import { isUuid } from "@/lib/uuid";

export type PatientActionResult = { error: string; field?: PatientFieldName } | undefined;

function formFromData(data: FormData): PatientForm {
  const form = emptyPatientForm();
  for (const key of Object.keys(form) as PatientFieldName[]) {
    form[key] = String(data.get(key) ?? "");
  }
  return form;
}

/** Erro da API: se a mensagem for de um campo conhecido, o formulário destaca esse campo. */
function apiFailure(error: ApiError): PatientActionResult {
  const field = fieldForMessage(error.message);
  return field ? { error: error.message, field } : { error: error.message };
}

export async function createPatientAction(formData: FormData): Promise<PatientActionResult> {
  const built = buildPatientPayload(formFromData(formData));
  if (!built.ok) return { error: built.message, field: built.field };

  let created: Patient;
  try {
    created = await apiFetch<Patient>("/patients", { method: "POST", json: built.payload });
  } catch (error) {
    if (error instanceof ApiError) return apiFailure(error);
    throw error; // inclusive o redirect de sessão expirada
  }
  redirect(`/pacientes/${created.id}`);
}

export async function updatePatientAction(patientId: string, formData: FormData): Promise<PatientActionResult> {
  if (!isUuid(patientId)) return { error: "Paciente não encontrado." };

  const built = buildPatientPayload(formFromData(formData));
  if (!built.ok) return { error: built.message, field: built.field };

  try {
    await apiFetch<Patient>(`/patients/${patientId}`, { method: "PUT", json: built.payload });
  } catch (error) {
    if (error instanceof ApiError) return apiFailure(error);
    throw error;
  }
  redirect(`/pacientes/${patientId}`);
}

export async function deactivatePatientAction(patientId: string): Promise<void> {
  if (!isUuid(patientId)) redirect("/pacientes");

  try {
    await apiFetch<void>(`/patients/${patientId}`, { method: "DELETE" });
  } catch (error) {
    if (error instanceof ApiError) {
      redirect(`/pacientes/${patientId}?erro=${encodeURIComponent(error.message)}`);
    }
    throw error;
  }
  redirect("/pacientes?desativado=1");
}

export async function reactivatePatientAction(patientId: string): Promise<void> {
  if (!isUuid(patientId)) redirect("/pacientes");

  try {
    await apiFetch<unknown>(`/patients/${patientId}/reactivate`, { method: "POST" });
  } catch (error) {
    if (error instanceof ApiError) {
      redirect(`/pacientes/${patientId}?erro=${encodeURIComponent(error.message)}`);
    }
    throw error;
  }
  redirect(`/pacientes/${patientId}?reativado=1`);
}

