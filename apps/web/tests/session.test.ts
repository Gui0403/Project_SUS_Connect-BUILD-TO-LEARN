import { describe, expect, it } from "vitest";
import {
    ACCESS_COOKIE,
    REFRESH_COOKIE,
    REFRESH_MAX_AGE_SECONDS,
    accessCookieMaxAge,
    jwtExpiresAt,
    sessionCookieOptions,
} from "../lib/session";

function fakeJwt(payload: object): string {
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
    return `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}.assinatura`;
}

describe("jwtExpiresAt", () => {
    it("lê o exp do token", () => {
        expect(jwtExpiresAt(fakeJwt({ sub: "1", exp: 1893456000 }))).toBe(1893456000);
    });

    it("devolve null para algo que não é um JWT", () => {
        expect(jwtExpiresAt("isto-nao-e-um-jwt")).toBeNull();
        expect(jwtExpiresAt("")).toBeNull();
    });

    it("devolve null quando o corpo não é um JSON válido", () => {
        expect(jwtExpiresAt("aaa.bbb.ccc")).toBeNull();
    });

    it("devolve null quando não há exp ou ele não é número", () => {
        expect(jwtExpiresAt(fakeJwt({ sub: "1" }))).toBeNull();
        expect(jwtExpiresAt(fakeJwt({ exp: "amanha" }))).toBeNull();
    });
});

describe("accessCookieMaxAge", () => {
    const now = 1_000_000;

    it("termina 30 segundos antes do token, para a renovação chegar a tempo", () => {
        expect(accessCookieMaxAge(fakeJwt({ exp: now + 900 }), now)).toBe(870);
    });

    it("nunca é negativo para um token já vencido", () => {
        expect(accessCookieMaxAge(fakeJwt({ exp: now - 500 }), now)).toBe(0);
    });

    it("usa 1 minuto quando não consegue ler o token", () => {
        expect(accessCookieMaxAge("lixo", now)).toBe(60);
    });
});

describe("sessionCookieOptions", () => {
    it("é sempre httpOnly e SameSite=Lax, em qualquer ambiente", () => {
        for (const secure of [true, false]) {
            const options = sessionCookieOptions(100, secure);
            expect(options.httpOnly).toBe(true);
            expect(options.sameSite).toBe("lax");
            expect(options.path).toBe("/");
        }
    });

    it("só marca Secure quando pedido (produção, com HTTPS)", () => {
        expect(sessionCookieOptions(100, true).secure).toBe(true);
        expect(sessionCookieOptions(100, false).secure).toBe(false);
    });

    it("repassa o maxAge", () => {
        expect(sessionCookieOptions(123, false).maxAge).toBe(123);
    });
});

describe("constantes da sessão", () => {
    it("os dois cookies têm nomes diferentes", () => {
        expect(ACCESS_COOKIE).not.toBe(REFRESH_COOKIE);
    });

    it("o refresh dura 7 dias, como na API", () => {
        expect(REFRESH_MAX_AGE_SECONDS).toBe(604800);
    });
});