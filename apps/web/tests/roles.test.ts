import { describe, expect, it } from "vitest";
import { ALL_ROLES, ROLE_LABELS, isRole, navFor } from "../lib/roles";

describe("roles", () => {
    it("todo papel tem um rótulo em português", () => {
        for (const role of ALL_ROLES) expect(ROLE_LABELS[role].length).toBeGreaterThan(0);
    });

    it("isRole reconhece só os papéis da API", () => {
        expect(isRole("ADMIN")).toBe(true);
        expect(isRole("DOCTOR")).toBe(true);
        expect(isRole("RECEPTIONIST")).toBe(true);
        expect(isRole("PATIENT")).toBe(false);
        expect(isRole("admin")).toBe(false);
        expect(isRole(undefined)).toBe(false);
    });

    it("todos os papéis veem o Início", () => {
        for (const role of ALL_ROLES) {
            expect(navFor(role).map((item) => item.href)).toContain("/");
        }
    });
});