import { cookies } from "next/headers";
import { IS_PRODUCTION } from "./env";
import {
    ACCESS_COOKIE,
    REFRESH_COOKIE,
    REFRESH_MAX_AGE_SECONDS,
    accessCookieMaxAge,
    sessionCookieOptions,
    type TokenPair,
} from "./session";

/** Grava os tokens em cookies httpOnly. Só funciona em Server Actions e Route Handlers. */
export async function setSessionCookies(tokens: TokenPair): Promise<void> {
    const store = await cookies();
    store.set(ACCESS_COOKIE, tokens.access_token, sessionCookieOptions(accessCookieMaxAge(tokens.access_token), IS_PRODUCTION));
    store.set(REFRESH_COOKIE, tokens.refresh_token, sessionCookieOptions(REFRESH_MAX_AGE_SECONDS, IS_PRODUCTION));
}

export async function clearSessionCookies(): Promise<void> {
    const store = await cookies();
    store.delete(ACCESS_COOKIE);
    store.delete(REFRESH_COOKIE);
}