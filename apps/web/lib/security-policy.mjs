// Regras de borda do BFF, em JavaScript puro para serem usadas tanto pelo next.config.mjs
// (que roda no Node, fora do TypeScript) quanto pelo middleware e pelos testes.

/** Caminhos que NÃO recebem no-store: arquivos estáticos do Next e o favicon. Todo o resto é tela ou dado. */
export const NO_STORE_SOURCE = "/((?!_next/static|_next/image|favicon.ico).*)";

/**
 * Diz se a resposta de um caminho deve trazer "Cache-Control: no-store".
 * @param {string} pathname
 * @returns {boolean}
 */
export function needsNoStore(pathname) {
    return new RegExp(`^${NO_STORE_SOURCE}$`).test(pathname);
}

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Defesa CSRF: uma mutação só passa se o cabeçalho Origin for o próprio host.
 * Cookie httpOnly sozinho não basta: outro site pode disparar uma requisição com o cookie do usuário.
 * Leitura (GET, HEAD) não muda estado e passa sem Origin.
 * @param {{ method: string, origin: string | null, host: string | null }} request
 * @returns {boolean}
 */
export function isSameOriginMutation({ method, origin, host }) {
    if (!UNSAFE_METHODS.has(method.toUpperCase())) return true;
    if (!origin || !host) return false;
    try {
        return new URL(origin).host === host;
    } catch {
        return false;
    }
}
