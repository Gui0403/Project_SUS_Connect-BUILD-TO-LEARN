"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { forwardedForHeader } from "@/lib/api";
import { API_URL } from "@/lib/env";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/session";
import { clearSessionCookies } from "@/lib/session-cookies";

/** Encerra a sessão: revoga o refresh token na API (se der) e apaga os cookies. */
export async function logoutAction(): Promise<void> {
    const store = await cookies();
    const access = store.get(ACCESS_COOKIE)?.value;
    const refresh = store.get(REFRESH_COOKIE)?.value;

    if (access && refresh) {
        try {
            await fetch(`${API_URL}/auth/logout`, {
                method: "POST",
                headers: { Authorization: `Bearer ${access}`, "Content-Type": "application/json", ...(await forwardedForHeader()) },
                body: JSON.stringify({ refresh_token: refresh }),
                cache: "no-store",
            });
        } catch {
            // sem conexão com a API: mesmo assim a sessão local é encerrada
        }
    }
    await clearSessionCookies();
    redirect("/login");
}