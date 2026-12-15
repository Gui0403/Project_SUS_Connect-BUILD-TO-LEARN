import { NextResponse } from "next/server";
import { absoluteUrl } from "@/lib/redirect-url";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/session";

// Destino quando a API recusa o token (401): limpa os cookies e volta ao login.
// Precisa ser uma rota (e não uma página) porque só Route Handlers e Server Actions podem apagar cookies.
export function GET(request: Request): NextResponse {
    const location = absoluteUrl("/login?reason=expired", {
        host: request.headers.get("host"),
        forwardedHost: request.headers.get("x-forwarder-host"),
        forwardedProto: request.headers.get("x-forwarder-proto")
    });
    const response = NextResponse.redirect(location);
    response.cookies.delete(ACCESS_COOKIE);
    response.cookies.delete(REFRESH_COOKIE);
    return response;
}