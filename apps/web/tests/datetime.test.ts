import { describe, expect, it } from "vitest";
import { CLINIC_OFFSET_MINUTES, formatClinicDateTime, localInputToUtcIso, utcIsoToLocalInput } from "../lib/datetime";

describe("datas do consultório (Cuiabá, UTC-04:00)", () => {
  it("usa o deslocamento de Cuiabá", () => {
    expect(CLINIC_OFFSET_MINUTES).toBe(-240);
  });

  it("converte o horário local para UTC", () => {
    expect(localInputToUtcIso("2026-12-20T14:30")).toBe("2026-12-20T18:30:00.000Z");
  });

  it("vira o dia quando a conversão passa da meia-noite", () => {
    expect(localInputToUtcIso("2026-12-20T22:00")).toBe("2026-12-21T02:00:00.000Z");
  });

  it("valor inválido devolve null", () => {
    expect(localInputToUtcIso("")).toBeNull();
    expect(localInputToUtcIso("20/12/2026 14:30")).toBeNull();
  });

  it("ida e volta preserva o horário do campo", () => {
    const iso = localInputToUtcIso("2026-12-20T09:05");
    expect(iso).not.toBeNull();
    expect(utcIsoToLocalInput(iso as string)).toBe("2026-12-20T09:05");
  });

  it("formata no horário do consultório, não em UTC", () => {
    expect(formatClinicDateTime("2026-12-20T18:30:00Z")).toBe("20/12/2026 14:30");
    expect(formatClinicDateTime("2026-12-21T02:00:00Z")).toBe("20/12/2026 22:00");
  });
});
