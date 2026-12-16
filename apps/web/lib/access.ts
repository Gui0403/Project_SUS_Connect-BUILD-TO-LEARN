// Para onde o BFF manda quando a API responde 403. A tela de acesso negado é o destino comum;
// a troca de senha pendente também chega como 403 e tem destino próprio.
export const ACCESS_DENIED_PATH = "/acesso-negado";
export const CHANGE_PASSWORD_PATH = "/change-password";

export function forbiddenDestination(detail: unknown): string {
    return detail === "Password change required" ? CHANGE_PASSWORD_PATH : ACCESS_DENIED_PATH;
}
