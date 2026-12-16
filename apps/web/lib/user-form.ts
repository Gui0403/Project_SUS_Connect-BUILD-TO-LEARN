// Regras do cadastro de usuário, espelho das regras da API (domínio). A API valida de novo.
import { isRole } from "./roles";

export const USER_PASSWORD_MIN = 10;
export const USER_PASSWORD_MAX = 128;

export type UserFormValues = {
  email: string;
  full_name: string;
  password: string;
  role: string;
  doctor_id: string;
};

export type UserFormErrors = Partial<Record<keyof UserFormValues, string>>;

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Mensagem do primeiro problema da senha, ou null. Mesma regra da API: 10 a 128 caracteres, diferente do e-mail. */
export function passwordError(password: string, email: string): string | null {
  if (password.length < USER_PASSWORD_MIN) return `A senha precisa ter pelo menos ${USER_PASSWORD_MIN} caracteres.`;
  if (password.length > USER_PASSWORD_MAX) return `A senha pode ter no máximo ${USER_PASSWORD_MAX} caracteres.`;
  if (password.toLowerCase() === email.trim().toLowerCase()) return "A senha não pode ser igual ao e-mail.";
  return null;
}

export function validateUserForm(values: UserFormValues): UserFormErrors {
  const errors: UserFormErrors = {};
  const email = values.email.trim().toLowerCase();
  if (!EMAIL.test(email)) errors.email = "Informe um e-mail válido.";

  if (!values.full_name.trim()) errors.full_name = "Informe o nome completo.";

  const passwordProblem = passwordError(values.password, email);
  if (passwordProblem) errors.password = passwordProblem;

  if (!isRole(values.role)) errors.role = "Escolha o perfil.";

  if (values.role === "DOCTOR" && !values.doctor_id) {
    errors.doctor_id = "Escolha o profissional vinculado.";
  } else if (values.role !== "DOCTOR" && values.doctor_id) {
    errors.doctor_id = "Só médicos podem ser vinculados a um profissional.";
  }

  return errors;
}
