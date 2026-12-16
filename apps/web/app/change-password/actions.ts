"use server";

import { redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import { clearSessionCookies } from "@/lib/session-cookies";

export type ActionResult = { error: string } | undefined;

export async function changePasswordAction(formData: FormData): Promise<ActionResult> {
    const current = String(formData.get("current_password") ?? "");
    const next = String(formData.get("new_password") ?? "");
    const confirm = String(formData.get("confirm_password") ?? "");

    if (!current || !next) return { error: "Preencha a senha atual e a nova senha." };
    if (next !== confirm) return { error: "A confirmação não confere com a nova senha." };

    try {
        await apiFetch<void>("/auth/change-password", {
            method: "POST",
            json: { current_password: current, new_password: next },
        });
    } catch (error) {
        if (error instanceof ApiError) return { error: error.message };
        throw error; // inclusive o redirect de sessão expirada, que NÃO deve ser engolido aqui
    }

    // A API encerra TODAS as sessões ao trocar a senha: apaga os cookies e pede um novo login.
    await clearSessionCookies();
    redirect("/login?changed=1");
}