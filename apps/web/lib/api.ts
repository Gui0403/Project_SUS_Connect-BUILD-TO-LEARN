import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { API_URL } from "./env";
import { messageFromDetail } from "./messages";
import { ACCESS_COOKIE } from "./session";

/** Erro devolvido pela API, com a mensagem já traduzida para o usuário. */
export class ApiError extends Error {
    status: number;

    constructor(status: number, message: string) {
        super(message);
        this.name = "ApiError";
        this.status = status;
    }
}

type Query = Record<string, string | number | boolean | null | undefined>;

type Options = {
    method?: string;
    json?: unknown;
    body?: FormData;
    query?: Query;
};

/** Repassa o IP de quem acessou, quando existe um proxy na frente (a auditoria da API registra esse IP). */
export function forwardedForHeader(): Record<string, string> {
    const value = headers().get("x-forwarded-for");
    return value ? { "X-Forwarded-For": value } : {};
}

async function toApiError(response: Response): Promise<ApiError> {
    let detail: unknown = undefined;
    try {
        detail = ((await response.json()) as { detail?: unknown }).detail;
    } catch {
        // resposta sem corpo JSON: cai na mensagem padrão
    }
    return new ApiError(response.status, messageFromDetail(detail));
}

/**
 * Chamada à API feita SEMPRE pelo servidor, com o access token do cookie httpOnly.
 * - sem token ou 401: a sessão é inválida, então limpa e manda para o login (/session/expired);
 * - outro erro: levanta ApiError, com a mensagem em português.
 */
export async function apiFetch<T>(path: string, options: Options = {}): Promise<T> {
    const token = cookies().get(ACCESS_COOKIE)?.value;
    if (!token) redirect("/session/expired");

    const url = new URL(API_URL + path);
    for (const [key, value] of Object.entries(options.query ?? {})) {
        if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
    }

    const requestHeaders: Record<string, string> = { Authorization: `Bearer ${token}`, ...forwardedForHeader() };
    let body: BodyInit | undefined;
    if (options.json !== undefined) {
        requestHeaders["Content-Type"] = "application/json";
        body = JSON.stringify(options.json);
    } else if (options.body) {
        body = options.body; // FormData: o fetch define o Content-Type com o boundary
    }

    const response = await fetch(url, { method: options.method ?? "GET", headers: requestHeaders, body, cache: "no-store" });

    if (response.status === 401) redirect("/session/expired");
    if (!response.ok) throw await toApiError(response);
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
}