import { describe, expect, it } from "vitest";
import { REASON_MAX_LENGTH, validateAppointmentForm } from "../lib/appointment-form";

const valid = {
  doctor_id: "3f2a6c1e-8b4d-4e2a-9c1f-0a1b2c3d4e5f",
  scheduled_at: "2030-01-15T10:00",
  reason: "Retorno",
};

describe("validação do formulário de atendimento", () => {
  it("aceita um formulário completo", () => {
    expect(validateAppointmentForm(valid)).toEqual({});
  });

  it("exige o profissional", () => {
    expect(validateAppointmentForm({ ...valid, doctor_id: "" })).toEqual({
      doctor_id: "Escolha o profissional.",
    });
  });

  it("exige data e hora", () => {
    expect(validateAppointmentForm({ ...valid, scheduled_at: "" })).toEqual({
      scheduled_at: "Informe a data e a hora do atendimento.",
    });
  });

  it("recusa data e hora que não se entendem", () => {
    expect(validateAppointmentForm({ ...valid, scheduled_at: "nao-e-data" })).toEqual({
      scheduled_at: "Informe a data e a hora do atendimento.",
    });
  });

  it("exige o motivo", () => {
    expect(validateAppointmentForm({ ...valid, reason: "" })).toEqual({
      reason: "Informe o motivo.",
    });
  });

  it("não aceita motivo só com espaços", () => {
    expect(validateAppointmentForm({ ...valid, reason: "   " })).toEqual({
      reason: "Informe o motivo.",
    });
  });

  it("aceita motivo com exatamente o limite de caracteres", () => {
    expect(validateAppointmentForm({ ...valid, reason: "a".repeat(REASON_MAX_LENGTH) })).toEqual({});
  });

  it("recusa motivo acima do limite de caracteres", () => {
    expect(validateAppointmentForm({ ...valid, reason: "a".repeat(REASON_MAX_LENGTH + 1) })).toEqual({
      reason: "O motivo pode ter no máximo 500 caracteres.",
    });
  });
});
