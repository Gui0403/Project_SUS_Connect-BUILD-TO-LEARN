// Endereço da API dentro da rede do Docker Compose. Só o SERVIDOR Next.js fala com a API:
// o navegador nunca recebe esse endereço (padrão BFF).
const origin = process.env.API_INTERNAL_URL ?? "http://api:8000";

export const API_ORIGIN = origin.replace(/\/$/, "");
export const API_URL = `${API_ORIGIN}/api/v1`;
export const IS_PRODUCTION = process.env.NODE_ENV === "production";