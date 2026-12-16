import { describe, expect, it } from "vitest";
import { USER_PASSWORD_MAX, USER_PASSWORD_MIN, passwordError, validateUserForm } from "../lib/user-form";
import { can } from "../lib/permissions";

const DOCTOR_ID = "3f2a6c1e-8b4d-4e2a-9c1f-0a1b2c3d4e5f";
const valid = {
  email: "recepcao2@susconnect.local",
  full_name: "Carla Souza",
  password: "Senha-forte-123",
  role: "RECEPTIONIST",
  doctor_id: "",
};

describe("cadastro de usuário: regras", () => {
  it("aceita um usuário da recepção completo", () => {
    expect(validateUserForm(valid)).toEqual({});
  });

  it("exige um e-mail com formato válido", () => {
    expect(validateUserForm({ ...valid, email: "sem-arroba" })).toEqual({ email: "Informe um e-mail válido." });
  });

  it("exige o nome completo", () => {
    expect(validateUserForm({ ...valid, full_name: " " })).toEqual({ full_name: "Informe o nome completo." });
  });

  it("exige senha com pelo menos 10 caracteres", () => {
    expect(validateUserForm({ ...valid, password: "a".repeat(USER_PASSWORD_MIN - 1) })).toEqual({
      password: "A senha precisa ter pelo menos 10 caracteres.",
    });
  });

  it("recusa senha acima do limite de caracteres", () => {
    expect(validateUserForm({ ...valid, password: "a".repeat(USER_PASSWORD_MAX + 1) })).toEqual({
      password: "A senha pode ter no máximo 128 caracteres.",
    });
  });

  it("recusa senha igual ao e-mail, sem diferenciar maiúsculas", () => {
    expect(validateUserForm({ ...valid, password: "RECEPCAO2@SUSCONNECT.LOCAL" })).toEqual({
      password: "A senha não pode ser igual ao e-mail.",
    });
  });

  it("exige o perfil", () => {
    expect(validateUserForm({ ...valid, role: "" })).toEqual({ role: "Escolha o perfil." });
  });

  it("exige o profissional vinculado para o perfil de médico", () => {
    expect(validateUserForm({ ...valid, role: "DOCTOR", doctor_id: "" })).toEqual({
      doctor_id: "Escolha o profissional vinculado.",
    });
  });

  it("aceita o médico com um profissional vinculado", () => {
    expect(validateUserForm({ ...valid, role: "DOCTOR", doctor_id: DOCTOR_ID })).toEqual({});
  });

  it("recusa vínculo com profissional para quem não é médico", () => {
    expect(validateUserForm({ ...valid, role: "RECEPTIONIST", doctor_id: DOCTOR_ID })).toEqual({
      doctor_id: "Só médicos podem ser vinculados a um profissional.",
    });
  });
});

describe("cadastro de usuário: acesso", () => {
  it("só o ADMIN cria usuários", () => {
    expect(can("ADMIN", "users.manage")).toBe(true);
    expect(can("DOCTOR", "users.manage")).toBe(false);
    expect(can("RECEPTIONIST", "users.manage")).toBe(false);
  });
});

describe("senha: regra compartilhada", () => {
  it("aceita uma senha válida e diferente do e-mail", () => {
    expect(passwordError("Temporaria-2030", "pessoa@susconnect.local")).toBeNull();
  });

  it("explica o mínimo de caracteres", () => {
    expect(passwordError("curta", "pessoa@susconnect.local")).toBe("A senha precisa ter pelo menos 10 caracteres.");
  });

  it("recusa a senha igual ao e-mail", () => {
    expect(passwordError("PESSOA@susconnect.local", "pessoa@susconnect.local")).toBe(
      "A senha não pode ser igual ao e-mail.",
    );
  });
});
