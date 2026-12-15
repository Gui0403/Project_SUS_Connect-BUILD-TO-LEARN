"use server";

import { redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import { validateExamFile } from "@/lib/exams";
import { isUuid } from "@/lib/uuid";

/** Anexa um exame ao paciente. Envio multipart: o arquivo segue direto para a API (limite de 10 MB). */
export async function attachExamAction(patientId: string, formData: FormData): Promise<void> {
  if (!isUuid(patientId)) redirect("/pacientes");
  const path = `/pacientes/${patientId}/exames`;

  const file = formData.get("file");
  const fileOrNull = file instanceof File ? file : null;
  const fileError = validateExamFile(fileOrNull);
  const name = String(formData.get("name") ?? "").trim();
  const performedAt = String(formData.get("performed_at") ?? "");
  if (fileError) redirect(`${path}?erro=${encodeURIComponent(fileError)}`);
  if (!name) redirect(`${path}?erro=${encodeURIComponent("Informe o nome do exame.")}`);
  if (!performedAt) redirect(`${path}?erro=${encodeURIComponent("Informe a data do exame.")}`);

  const body = new FormData();
  body.set("patient_id", patientId);
  body.set("name", name);
  body.set("performed_at", performedAt);
  const appointmentId = String(formData.get("appointment_id") ?? "");
  if (isUuid(appointmentId)) body.set("appointment_id", appointmentId);
  body.set("file", fileOrNull as File);

  try {
    await apiFetch("/exams", { method: "POST", body });
  } catch (error) {
    if (error instanceof ApiError) redirect(`${path}?erro=${encodeURIComponent(error.message)}`);
    throw error;
  }
  redirect(path);
}
