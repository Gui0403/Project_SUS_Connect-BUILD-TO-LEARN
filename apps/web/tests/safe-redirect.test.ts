import { describe, expect, it } from "vitest";
import { safeNextPath } from "../lib/safe-redirect";

describe("safeNextPath", () => {
    it("aceita caminhos internos, com query", () => {
        expect(safeNextPath("/pacientes")).toBe("/pacientes");
        expect(safeNextPath("/pacientes?page=2&q=maria")).toBe("/pacientes?page=2&q=maria");
    });

    it("usa o padrão quando não há valor", () => {
        expect(safeNextPath(undefined)).toBe("/");
        expect(safeNextPath(null)).toBe("/");
        expect(safeNextPath("")).toBe("/");
    });

    it("recusa URLs externas (open redirect)", () => {
        expect(safeNextPath("https://evil.com")).toBe("/");
        expect(safeNextPath("http://evil.com/login")).toBe("/");
    });

    it("recusa '//host', que o navegador trata como outro site", () => {
        expect(safeNextPath("//evil.com")).toBe("/");
        expect(safeNextPath("/\\evil.com")).toBe("/");
    });

    it("recusa esquemas perigosos", () => {
        expect(safeNextPath("javascript:alert(1)")).toBe("/");
    });

    it("recusa quebras de linha (injeção de cabeçalho)", () => {
        expect(safeNextPath("/ok\r\nSet-Cookie: x=1")).toBe("/");
    });

    it("aceita um padrão personalizado", () => {
        expect(safeNextPath("https://evil.com", "/inicio")).toBe("/inicio");
    });
});