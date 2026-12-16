import { NextResponse, type NextRequest } from "next/server";
import { API_URL, IS_PRODUCTION } from "@/lib/env";
import { InFlightCache } from "@/lib/in-flight";
import { absoluteUrl } from "@/lib/redirect-url";
import { isSameOriginMutation } from "@/lib/security-policy.mjs";
import {
    ACCESS_COOKIE,
    REFRESH_COOKIE,
    REFRESH_MAX_AGE_SECONDS,
    accessCookieMaxAge,
    sessionCookieOptions,
    type TokenPair,
} from "@/lib/session";

const PUBLIC_PATHS = ["/login", "/session/expired"];

// O refresh token é de uso único: duas requisições simultâneas com o mesmo cookie vencido NÃO podem
// renovar duas vezes (a API trataria a segunda como roubo e derrubaria a sessão). Só uma renova.
const refreshes = new InFlightCache<TokenPair | null>(10_000);

function isPublic(pathname: string): boolean {
    return PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

// O middleware do Next EXIGE URL absoluta no redirecionamento (com caminho relativo ele lança "Invalid URL").
// O host vem do cabeçalho que o navegador enviou, e não de request.url, que dentro do Docker pode ser 0.0.0.0.
function redirectTo(request: NextRequest, path: string): NextResponse {
    return NextResponse.redirect(
        absoluteUrl(path, {
            host: request.headers.get("host"),
            forwardedHost: request.headers.get("x-forwarded-host"),
            forwardedProto: request.headers.get("x-forwarded-proto"),
            protocol: request.nextUrl.protocol,
        }),
    );
}

function refreshTokens(refreshToken: string): Promise<TokenPair | null> {
    return refreshes.run(refreshToken, async () => {
        try {
            const response = await fetch(`${API_URL}/auth/refresh`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ refresh_token: refreshToken }),
                cache: "no-store",
            });
            return response.ok ? ((await response.json()) as TokenPair) : null;
        } catch {
            return null;
        }
    });
}

function writeSessionCookies(response: NextResponse, tokens: TokenPair): void {
    response.cookies.set(ACCESS_COOKIE, tokens.access_token, sessionCookieOptions(accessCookieMaxAge(tokens.access_token), IS_PRODUCTION));
    response.cookies.set(REFRESH_COOKIE, tokens.refresh_token, sessionCookieOptions(REFRESH_MAX_AGE_SECONDS, IS_PRODUCTION));
}

export async function middleware(request: NextRequest): Promise<NextResponse> {
    const { pathname, search } = request.nextUrl;

    // Defesa CSRF: uma mutação de outro site é recusada antes de qualquer coisa (inclusive antes do refresh).
    // O host vem do cabeçalho encaminhado pelo proxy, se houver; senão, do próprio Host.
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    if (!isSameOriginMutation({ method: request.method, origin: request.headers.get("origin"), host })) {
        return new NextResponse("Requisição recusada.", { status: 403 });
    }
    const access = request.cookies.get(ACCESS_COOKIE)?.value;
    const refresh = request.cookies.get(REFRESH_COOKIE)?.value;

    // O cookie de acesso venceu, mas ainda há refresh: renova ANTES de a página renderizar.
    if (!access && refresh) {
        const tokens = await refreshTokens(refresh);
        if (!tokens) {
            const response = redirectTo(request, "/login?reason=expired");
            response.cookies.delete(ACCESS_COOKIE);
            response.cookies.delete(REFRESH_COOKIE);
            return response;
        }
        if (pathname === "/login") {
            const response = redirectTo(request, "/");
            writeSessionCookies(response, tokens);
            return response;
        }
        // Atualiza também os cookies da requisição em andamento: a página já renderiza com o token novo.
        request.cookies.set(ACCESS_COOKIE, tokens.access_token);
        request.cookies.set(REFRESH_COOKIE, tokens.refresh_token);
        const response = NextResponse.next({ request });
        writeSessionCookies(response, tokens);
        return response;
    }

    if (!access && !isPublic(pathname)) {
        return redirectTo(request, `/login?next=${encodeURIComponent(pathname + search)}`);
    }
    if (access && pathname === "/login") return redirectTo(request, "/");
    return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };