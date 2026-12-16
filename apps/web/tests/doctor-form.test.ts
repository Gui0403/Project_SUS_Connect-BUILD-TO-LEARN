import { describe, expect, it } from "vitest";
import { UF_CODES, validateDoctorForm } from "../lib/doctor-form";
import { can } from "../lib/permissions";

const valid = {
  full_name: "Dra. Ana Demo",
  license_number: "123456",
  license_state: "MT",
  specialty: "Clínica Geral",
};

describe("cadastro de profissional: regras", () => {
  it("aceita um cadastro completo", () => {
    expect(validateDoctorForm(valid)).toEqual({});
  });

  it("exige o nome completo, sem aceitar só espaços", () => {
    expect(validateDoctorForm({ ...valid, full_name: "   " })).toEqual({ full_name: "Informe o nome completo." });
  });

  it("recusa nome com mais de 200 caracteres", () => {
    expect(validateDoctorForm({ ...valid, full_name: "a".repeat(201) })).toEqual({
      full_name: "O nome pode ter no máximo 200 caracteres.",
    });
  });

  it("exige o número do registro", () => {
    expect(validateDoctorForm({ ...valid, license_number: "" })).toEqual({
      license_number: "Informe o número do registro.",
    });
  });

  it("recusa número de registro com mais de 20 caracteres", () => {
    expect(validateDoctorForm({ ...valid, license_number: "1".repeat(21) })).toEqual({
      license_number: "O número do registro pode ter no máximo 20 caracteres.",
    });
  });

  it("aceita apenas uma UF brasileira", () => {
    expect(validateDoctorForm({ ...valid, license_state: "XX" })).toEqual({
      license_state: "Escolha a UF do registro.",
    });
  });

  it("a lista de UFs tem os 27 estados e o Distrito Federal", () => {
    expect(UF_CODES).toHaveLength(27);
    expect(UF_CODES).toContain("DF");
  });

  it("exige a especialidade", () => {
    expect(validateDoctorForm({ ...valid, specialty: "" })).toEqual({ specialty: "Informe a especialidade." });
  });

  it("só o ADMIN gerencia profissionais", () => {
    expect(can("ADMIN", "doctors.manage")).toBe(true);
    expect(can("DOCTOR", "doctors.manage")).toBe(false);
    expect(can("RECEPTIONIST", "doctors.manage")).toBe(false);
  });
});

describe("número do registro do profissional", () => {
  const base = { full_name: "Dr. Teste", license_state: "MS", specialty: "Clínica Geral" };

  it("recusa a UF junto com o número, como em '123456 / MS'", () => {
    expect(validateDoctorForm({ ...base, license_number: "123456 / MS" })).toEqual({
      license_number: "Informe só o número do registro, sem UF nem barra (ex.: 123456).",
    });
  });

  it("recusa letras no número do registro", () => {
    expect(validateDoctorForm({ ...base, license_number: "CRM123" })).toEqual({
      license_number: "Informe só o número do registro, sem UF nem barra (ex.: 123456).",
    });
  });

  it("aceita o número só com dígitos, sem espaços ao redor", () => {
    expect(validateDoctorForm({ ...base, license_number: " 123456 " })).toEqual({});
  });
});
