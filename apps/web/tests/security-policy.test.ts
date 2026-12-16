import { describe, expect, it } from "vitest";
import { isSameOriginMutation, needsNoStore } from "../lib/security-policy.mjs";

describe("needsNoStore", () => {
    it("marca as telas da aplicação para não serem guardadas em cache", () => {
        expect(needsNoStore("/")).toBe(true);
        expect(needsNoStore("/pacientes/123")).toBe(true);
        expect(needsNoStore("/atendimentos")).toBe(true);
    });

    it("deixa de fora os arquivos estáticos do Next e o favicon", () => {
        expect(needsNoStore("/_next/static/chunks/app.js")).toBe(false);
        expect(needsNoStore("/_next/image")).toBe(false);
        expect(needsNoStore("/favicon.ico")).toBe(false);
    });
});

describe("isSameOriginMutation", () => {
    it("deixa passar leitura (GET) sem Origin", () => {
        expect(isSameOriginMutation({ method: "GET", origin: null, host: "localhost:3000" })).toBe(true);
    });

    it("aceita mutação cuja origem é o próprio host", () => {
        expect(
            isSameOriginMutation({ method: "POST", origin: "http://localhost:3000", host: "localhost:3000" }),
        ).toBe(true);
    });

    it("recusa mutação vinda de outra origem", () => {
        expect(
            isSameOriginMutation({ method: "POST", origin: "https://site-malicioso.example", host: "localhost:3000" }),
        ).toBe(false);
    });

    it("recusa mutação sem cabeçalho Origin", () => {
        expect(isSameOriginMutation({ method: "PUT", origin: null, host: "localhost:3000" })).toBe(false);
    });

    it("recusa Origin malformado", () => {
        expect(isSameOriginMutation({ method: "DELETE", origin: "não é url", host: "localhost:3000" })).toBe(false);
    });
});
