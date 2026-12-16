import { describe, expect, it } from "vitest";
import { forbiddenDestination } from "../lib/access";

describe("forbiddenDestination", () => {
    it("manda para a tela de troca de senha quando a API exige a troca", () => {
        expect(forbiddenDestination("Password change required")).toBe("/change-password");
    });

    it("manda para acesso negado em qualquer outro 403", () => {
        expect(forbiddenDestination("Forbidden")).toBe("/acesso-negado");
    });

    it("manda para acesso negado quando a API não envia detalhe", () => {
        expect(forbiddenDestination(undefined)).toBe("/acesso-negado");
    });
});
