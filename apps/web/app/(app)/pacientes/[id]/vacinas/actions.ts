"use server";

import { redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import type { Vaccine } from "@/lib/types";
import { isUuid } from "@/lib/uuid";

function field(data: FormData, key: string): string {
  return String(data.get(key) ?? "").trim();
}

export async function registerVaccineAction(patientId: string, formData: FormData): Promise<void> {
  if (!isUuid(patientId)) redirect("/pacientes");
  const path = `/pacientes/${patientId}/vacinas`;
  const body = {
    vaccine_name: field(formData, "vaccine_name"),
    dose: field(formData, "dose"),
    lot_number: field(formData, "lot_number") || null,
    applied_at: field(formData, "applied_at"),
  };
  if (!body.vaccine_name || !body.dose || !body.applied_at) {
    redirect(`${path}?erro=${encodeURIComponent("Informe a vacina, a dose e a data de aplicação.")}`);
  }
  try {
    await apiFetch<Vaccine>(`/patients/${patientId}/vaccines`, { method: "POST", json: body });
  } catch (error) {
    if (error instanceof ApiError) redirect(`${path}?erro=${encodeURIComponent(error.message)}`);
    throw error;
  }
  redirect(path);
}
