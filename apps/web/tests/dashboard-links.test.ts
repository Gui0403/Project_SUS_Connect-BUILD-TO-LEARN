import { describe, expect, it } from "vitest";
import {
  apiActiveParam,
  appointmentsHref,
  parsePatientSituacao,
  patientsHref,
  upcomingSince,
} from "../lib/dashboard-links";

describe("links do painel e filtros das listas", () => {
  it("o link de próximos atendimentos filtra agendados e marca o recorte de data", () => {
    expect(appointmentsHref("proximos")).toBe("/atendimentos?status=SCHEDULED&proximos=1");
  });

  it("o link de agendados filtra só pelo status, sem o recorte de data", () => {
    expect(appointmentsHref("agendados")).toBe("/atendimentos?status=SCHEDULED");
  });

  it("o link de todos os atendimentos não tem filtro", () => {
    expect(appointmentsHref("todos")).toBe("/atendimentos");
  });

  it("o link de pacientes ativos leva a situação na URL", () => {
    expect(patientsHref("ativos")).toBe("/pacientes?situacao=ativos");
  });

  it("o link de todos os pacientes não tem filtro", () => {
    expect(patientsHref("todos")).toBe("/pacientes");
  });

  it("ativos vira active=true na API e inativos vira active=false", () => {
    expect(apiActiveParam("ativos")).toBe(true);
    expect(apiActiveParam("inativos")).toBe(false);
  });

  it("todos não manda o parâmetro active para a API", () => {
    expect(apiActiveParam("todos")).toBeUndefined();
  });

  it("valor desconhecido na URL cai em todos", () => {
    expect(parsePatientSituacao("qualquer-coisa")).toBe("todos");
    expect(parsePatientSituacao(undefined)).toBe("todos");
  });

  it("próximos usa o instante atual em UTC como início", () => {
    const now = new Date("2030-01-15T12:30:00.000Z");
    expect(upcomingSince(true, now)).toBe("2030-01-15T12:30:00.000Z");
  });

  it("sem o recorte de próximos não há data de início", () => {
    expect(upcomingSince(false, new Date("2030-01-15T12:30:00.000Z"))).toBeUndefined();
  });
});
