"use server";

import { redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import { type DoctorFormValues, validateDoctorForm } from "@/lib/doctor-form";
import type { Doctor } from "@/lib/types";
import { isUuid } from "@/lib/uuid";

function field(data: FormData, key: string): string {
  return String(data.get(key) ?? "").trim();
}

/** Volta para a tela de origem com a mensagem. Usa redirect (que lança erro por dentro): nunca dentro de try. */
function fail(path: string, message: string): never {
  redirect(`${path}?erro=${encodeURIComponent(message)}`);
}

export async function createDoctorAction(formData: FormData): Promise<void> {
  const errorPath = "/profissionais/novo";
  const values: DoctorFormValues = {
    full_name: field(formData, "full_name"),
    license_number: field(formData, "license_number"),
    license_state: field(formData, "license_state").toUpperCase(),
    specialty: field(formData, "specialty"),
  };
  const firstError = Object.values(validateDoctorForm(values))[0];
  if (firstError) fail(errorPath, firstError);

  let created: Doctor;
  try {
    created = await apiFetch<Doctor>("/doctors", { method: "POST", json: values });
  } catch (error) {
    if (error instanceof ApiError) fail(errorPath, error.message);
    throw error; // inclusive o redirect de sessão expirada
  }
  redirect(`/profissionais/${created.id}?criado=1`);
}

export async function deactivateDoctorAction(doctorId: string): Promise<void> {
  if (!isUuid(doctorId)) redirect("/profissionais");
  const path = `/profissionais/${doctorId}`;
  try {
    await apiFetch(`/doctors/${doctorId}`, { method: "DELETE" });
  } catch (error) {
    if (error instanceof ApiError) fail(path, error.message);
    throw error;
  }
  redirect(`${path}?desativado=1`);
}
