import { describe, expect, it } from "vitest";
import { buildPatientPayload, emptyPatientForm, fieldForMessage, patientToForm, type PatientForm } from "../lib/patient-form";
import type { Patient } from "../lib/types";

function filledForm(overrides: Partial<PatientForm> = {}): PatientForm {
  return {
    ...emptyPatientForm(),
    full_name: "  Maria Teste  ",
    cpf: "123.456.789-01",
    birth_date: "1985-04-12",
    sex: "F",
    phone: "(67) 99999-0000",
    email: "  maria@example.com ",
    street: "Rua das Flores",
    number: "100",
    district: "Centro",
    city: "Campo Grande",
    state: "ms",
    zip_code: "79002-000",
    ...overrides,
  };
}

describe("montagem do payload do paciente", () => {
  it("remove máscaras e espaços e deixa o endereço pronto", () => {
    const result = buildPatientPayload(filledForm());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.payload.full_name).toBe("Maria Teste");
    expect(result.payload.cpf).toBe("12345678901");
    expect(result.payload.phone).toBe("67999990000");
    expect(result.payload.email).toBe("maria@example.com");
    expect(result.payload.address).toEqual({
      street: "Rua das Flores",
      number: "100",
      district: "Centro",
      city: "Campo Grande",
      state: "MS",
      zip_code: "79002000",
    });
  });

  it("campos opcionais vazios viram null", () => {
    const result = buildPatientPayload(
      filledForm({ cns: "", phone: "", email: "", street: "", number: "", district: "", city: "", state: "", zip_code: "" }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.payload.cns).toBeNull();
    expect(result.payload.phone).toBeNull();
    expect(result.payload.email).toBeNull();
    expect(result.payload.address).toBeNull();
  });

  it("nome obrigatório", () => {
    expect(buildPatientPayload(filledForm({ full_name: "   " }))).toMatchObject({ ok: false, field: "full_name" });
  });

  it("CPF precisa de 11 dígitos", () => {
    expect(buildPatientPayload(filledForm({ cpf: "123" }))).toMatchObject({ ok: false, field: "cpf" });
  });

  it("CNS, quando informado, precisa de 15 dígitos", () => {
    expect(buildPatientPayload(filledForm({ cns: "123" }))).toMatchObject({ ok: false, field: "cns" });
    const ok = buildPatientPayload(filledForm({ cns: "123 4567 8901 2345" }));
    expect(ok.ok && ok.payload.cns).toBe("123456789012345");
  });

  it("data de nascimento e sexo são obrigatórios", () => {
    expect(buildPatientPayload(filledForm({ birth_date: "" }))).toMatchObject({ ok: false, field: "birth_date" });
    expect(buildPatientPayload(filledForm({ sex: "" }))).toMatchObject({ ok: false, field: "sex" });
  });

  it("endereço é tudo ou nada", () => {
    expect(buildPatientPayload(filledForm({ zip_code: "" }))).toMatchObject({ ok: false, field: "zip_code" });
  });
});

describe("edição", () => {
  it("preenche o formulário a partir do paciente", () => {
    const patient: Patient = {
      id: "7f9c1a2e-1111-4a4b-9c3d-000000000001",
      full_name: "Maria Teste",
      cpf: "12345678901",
      cns: null,
      birth_date: "1985-04-12",
      sex: "F",
      phone: null,
      email: null,
      address: null,
      active: true,
    };
    const form = patientToForm(patient);
    expect(form.cpf).toBe("12345678901");
    expect(form.cns).toBe("");
    expect(form.street).toBe("");
  });
});

describe("erros da API nos campos", () => {
  it("mensagens conhecidas apontam o campo certo", () => {
    expect(fieldForMessage("CPF inválido.")).toBe("cpf");
    expect(fieldForMessage("Já existe um paciente cadastrado com este CPF.")).toBe("cpf");
    expect(fieldForMessage("A data de nascimento não pode estar no futuro.")).toBe("birth_date");
  });

  it("mensagem desconhecida não aponta campo", () => {
    expect(fieldForMessage("Erro qualquer")).toBeNull();
  });
});
