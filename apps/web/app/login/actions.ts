"use server";

import { redirect } from "next/navigation";
import { forwardedForHeader } from "@/lib/api";
import { API_URL } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-redirect";
import type { TokenPair } from "@/lib/session";
import { setSessionCookies } from "@/lib/session-cookies";

export type ActionResult = { error: string } | undefined;

export async function loginAction(formData: FormData): Promise<ActionResult> {
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const next = safeNextPath(String(formData.get("next") ?? ""));

    if (!email || !password) return { error: "Informe o e-mail e a senha." };

    let response: Response;
    try {
        response = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json", ...(await forwardedForHeader()) },
            body: JSON.stringify({ email, password }),
            cache: "no-store",
        });
    } catch {
        return { error: "Não foi possível falar com o servidor. Tente novamente." };
    }

    if (response.status === 401) return { error: "E-mail ou senha incorretos." };
    if (!response.ok) return { error: "Não foi possível entrar agora. Tente novamente em instantes." };

    await setSessionCookies((await response.json()) as TokenPair);
    redirect(next); // fora do try: redirect() funciona levantando uma exceção especial do Next
}