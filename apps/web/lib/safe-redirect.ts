/**
 * Valida o parâmetro `?next=` de redirecionamento depois do login.
 * Só aceita caminhos internos: aceitar uma URL externa seria um "open redirect" (golpe de phishing / vulnerabilidade de segurança).
 */

export function safeNextPath(value: string | null | undefined, fallback: string = "/"): string {
    if (!value) return fallback;
    if (!value.startsWith("/")) return fallback; // "https://evil.com", "javascript:..."
    if (value.startsWith("//")) return fallback; // "//evil.com" é um host
    if (/[\r\n\t]/.test(value) || value.startsWith("/\\")) return fallback; // injeção de cabeçalho
    return value;
}