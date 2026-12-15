// Regras dos cookies de sessão. Sem dependencia de Next nem de React, para poderem ser testadas de forma isolada.

export const ACCESS_COOKIE = "sus_access";
export const REFRESH_COOKIE = "sus_refresh";
export const REFRESH_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // igual ao refresh token da API (7 dias)

// O cookie de acesso "morre" um pouco ANTES do token, para o middleware renovar a sessão a tempo.
// e o usuário nunca ver um 401 opr causa de diferença de relógio.
const ACCESSSAFETY_MARGIN_SECONDS = 30;
const ACCESS_FALLBACK_SECONDS = 60;

export type TokenPair = {
    access_token: string;
    refresh_token: string;
    token_type?: string;
};

/** Lê o `exp` (segundos desde 70s) de um JWT, SEM validar a assinatura: só para decidir quando renovar. */
export function jwtExpiresAt(token: string): number | null {
    try {
        const payload = token.split(".")[1];
        if (!payload) return null;
        const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
        const exp = (JSON.parse(json) as { exp?: unknown }).exp;
        return typeof exp === "number" ? exp : null;
    } catch {
        return null;
    }
}

export function accessCookieMaxAge(token: string, nowSeconds: number = Math.floor(Date.now() / 1000)): number {
    const exp = jwtExpiresAt(token);
    if (exp === null) return ACCESS_FALLBACK_SECONDS;
    return Math.max(0, exp - nowSeconds - ACCESSSAFETY_MARGIN_SECONDS);
}

/** Cookie que o JavaScript do navegador NUNCA consegue ler (httpOnly): é o que reduz o estrago de um XSS */
export function sessionCookieOptions(maxAge: number, secure: boolean) {
    return { httpOnly: true, sameSite: "lax" as const, secure, path: "/", maxAge };
}