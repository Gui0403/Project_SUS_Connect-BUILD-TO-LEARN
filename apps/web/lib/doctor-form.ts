// Regras do cadastro de profissional. A API valida de novo; aqui a tela mostra o erro antes de enviar.
export const UF_CODES = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
  "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

export type DoctorFormValues = {
  full_name: string;
  license_number: string;
  license_state: string;
  specialty: string;
};

export type DoctorFormErrors = Partial<Record<keyof DoctorFormValues, string>>;

export function validateDoctorForm(values: DoctorFormValues): DoctorFormErrors {
  const errors: DoctorFormErrors = {};
  const name = values.full_name.trim();
  if (!name) errors.full_name = "Informe o nome completo.";
  else if (name.length > 200) errors.full_name = "O nome pode ter no máximo 200 caracteres.";

  const license = values.license_number.trim();
  if (!license) errors.license_number = "Informe o número do registro.";
  else if (license.length > 20) errors.license_number = "O número do registro pode ter no máximo 20 caracteres.";
  else if (!/^\d+$/.test(license)) {
    errors.license_number = "Informe só o número do registro, sem UF nem barra (ex.: 123456).";
  }

  if (!(UF_CODES as readonly string[]).includes(values.license_state)) {
    errors.license_state = "Escolha a UF do registro.";
  }

  const specialty = values.specialty.trim();
  if (!specialty) errors.specialty = "Informe a especialidade.";
  else if (specialty.length > 100) errors.specialty = "A especialidade pode ter no máximo 100 caracteres.";

  return errors;
}
