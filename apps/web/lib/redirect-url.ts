// Monta a URL ABSOLUTA de um redirecionamento a partir dos cabeçalhos que o NAVEGADOR enviou.
//
// Por que existe: o middleware do Next normaliza o cabeçalho `Location` de toda resposta criando uma URL com ele.
// Um caminho relativo ("/login") faz o Next lançar "TypeError: Invalid URL" ANTES de a resposta sair. Já usar
// `request.url` seria arriscado no Docker: lá o Next pode enxergar a si mesmo como "0.0.0.0:3000", um endereço
// que o navegador não consegue abrir. O cabeçalho Host é o endereço que o usuário realmente digitou.

export type HostInfo = {
    host: string | null;
    forwardedHost?: string | null;
    forwardedProto?: string | null;
    protocol?: string;
};

function firstValue(value: string | null | undefined): string | null {
    if (!value) return null;
    const first = value.split(",")[0]?.trim();
    return first ? first : null;
}

export function absoluteUrl(path: string, info: HostInfo): string {
    if (!path.startsWith("/") || path.startsWith("//")) {
        throw new Error("O redirecionamento deve apontar para um caminho interno, como /login.");
    }
    const host = firstValue(info.forwardedHost) ?? firstValue(info.host);
    if (!host) throw new Error("Não foi possível descobrir o host da requisição.");

    const declared = (firstValue(info.forwardedProto) ?? (info.protocol ?? "http")).replace(/:$/, "");
    const protocol = declared === "https" ? "https" : "http";
    return `${protocol}://${host}${path}`;
}