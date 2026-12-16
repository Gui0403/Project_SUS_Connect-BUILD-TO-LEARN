"use server";

import { redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import { validateUserForm } from "@/lib/user-form";
import type { Role } from "@/lib/types";

function field(data: FormData, key: string): string {
  return String(data.get(key) ?? "").trim();
}

/** Volta para a tela de origem com a mensagem. Usa redirect (que lança erro por dentro): nunca dentro de try. */
function fail(path: string, message: string): never {
  redirect(`${path}?erro=${encodeURIComponent(message)}`);
}

export async function createUserAction(formData: FormData): Promise<void> {
  const errorPath = "/usuarios/novo";
  // A senha não passa por trim: espaços fazem parte do que a pessoa digitou.
  const values = {
    email: field(formData, "email"),
    full_name: field(formData, "full_name"),
    password: String(formData.get("password") ?? ""),
    role: field(formData, "role"),
    doctor_id: field(formData, "doctor_id"),
  };
  const firstError = Object.values(validateUserForm(values))[0];
  if (firstError) fail(errorPath, firstError);

  const role = values.role as Role;
  try {
    await apiFetch("/users", {
      method: "POST",
      json: {
        email: values.email,
        password: values.password,
        full_name: values.full_name,
        role,
        doctor_id: role === "DOCTOR" ? values.doctor_id : null,
      },
    });
  } catch (error) {
    if (error instanceof ApiError) fail(errorPath, error.message);
    throw error; // inclusive o redirect de sessão expirada
  }
  redirect(`${errorPath}?criado=1`);
}
