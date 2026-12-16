import { describe, expect, it } from "vitest";
import { AUDIT_ACTIONS, AUDIT_ACTION_LABELS, actorLabel, dayBounds, parseAuditFilters, userNamesById } from "../lib/audit";
import { can } from "../lib/permissions";
import { navFor } from "../lib/roles";

describe("auditoria: rótulos e filtros", () => {
  it("toda ação registrada tem um rótulo em português", () => {
    for (const action of AUDIT_ACTIONS) {
      expect(AUDIT_ACTION_LABELS[action]).toBeTruthy();
    }
  });

  it("aceita uma ação conhecida", () => {
    expect(parseAuditFilters({ acao: "LOGIN_FAILED" }).action).toBe("LOGIN_FAILED");
  });

  it("descarta uma ação desconhecida", () => {
    expect(parseAuditFilters({ acao: "DROP TABLE" }).action).toBeUndefined();
  });

  it("aceita um identificador válido de profissional ou usuário", () => {
    const id = "3f2a6c1e-8b4d-4e2a-9c1f-0a1b2c3d4e5f";
    expect(parseAuditFilters({ ator: id }).actor_id).toBe(id);
  });

  it("descarta um identificador que não é válido", () => {
    expect(parseAuditFilters({ ator: "abc" }).actor_id).toBeUndefined();
  });

  it("um dia inteiro vai da meia-noite de Cuiabá até o último instante dele, em UTC", () => {
    expect(dayBounds("2030-01-10")).toEqual({
      since: "2030-01-10T04:00:00.000Z",
      until: "2030-01-11T03:59:59.999Z",
    });
  });

  it("recusa uma data que não existe no calendário", () => {
    expect(dayBounds("2030-02-31")).toBeNull();
  });

  it("recusa um texto que não está no formato de data", () => {
    expect(dayBounds("10/01/2030")).toBeNull();
  });

  it("o filtro de período usa o início do primeiro dia e o fim do último", () => {
    const filters = parseAuditFilters({ desde: "2030-01-10", ate: "2030-01-12" });
    expect(filters.since).toBe("2030-01-10T04:00:00.000Z");
    expect(filters.until).toBe("2030-01-13T03:59:59.999Z");
  });
});

describe("auditoria: acesso", () => {
  it("só o ADMIN pode ler a auditoria", () => {
    expect(can("ADMIN", "audit.read")).toBe(true);
    expect(can("DOCTOR", "audit.read")).toBe(false);
    expect(can("RECEPTIONIST", "audit.read")).toBe(false);
  });

  it("o ADMIN vê o link de auditoria no menu", () => {
    expect(navFor("ADMIN").map((item) => item.href)).toContain("/auditoria");
  });

  it("médico e recepção não veem o link de auditoria", () => {
    expect(navFor("DOCTOR").map((item) => item.href)).not.toContain("/auditoria");
    expect(navFor("RECEPTIONIST").map((item) => item.href)).not.toContain("/auditoria");
  });
});

describe("nome de quem fez a ação na auditoria", () => {
  const names = userNamesById([{ id: "u1", full_name: "Ana Souza" }]);

  it("mostra o nome do usuário", () => {
    expect(actorLabel("u1", names)).toBe("Ana Souza");
  });

  it("usuário que não está na lista vira texto neutro", () => {
    expect(actorLabel("u9", names)).toBe("Usuário não encontrado");
  });

  it("registro sem ator mostra traço", () => {
    expect(actorLabel(null, names)).toBe("—");
  });
});
