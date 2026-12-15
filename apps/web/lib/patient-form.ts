// Regras do formulário de paciente: converte o que a pessoa digitou no payload da API.
// A validação de verdade (CPF com dígitos verificadores, data futura etc.) é da API; aqui só
// evitamos mandar lixo e mostramos o erro no campo certo.
import type { Address, Patient, Sex } from "./types";

export const ADDRESS_FIELDS = ["street", "number", "district", "city", "state", "zip_code"] as const;

export type PatientForm = {
  full_name: string;
  cpf: string;
  cns: string;
  birth_date: string;
  sex: string;
  phone: string;
  email: string;
  street: string;
  number: string;
  district: string;
  city: string;
  state: string;
  zip_code: string;
};

export type PatientFieldName = keyof PatientForm;

export type PatientPayload = {
  full_name: string;
  cpf: string;
  cns: string | null;
  birth_date: string;
  sex: Sex;
  phone: string | null;
  email: string | null;
  address: Address | null;
};

export type BuildResult =
  | { ok: true; payload: PatientPayload }
  | { ok: false; field: PatientFieldName; message: string };

const SEXES: Sex[] = ["F", "M", "OTHER"];

export function emptyPatientForm(): PatientForm {
  return {
    full_name: "",
    cpf: "",
    cns: "",
    birth_date: "",
    sex: "",
    phone: "",
    email: "",
    street: "",
    number: "",
    district: "",
    city: "",
    state: "",
    zip_code: "",
  };
}

/** Valores do paciente para preencher o formulário de edição. */
export function patientToForm(patient: Patient): PatientForm {
  return {
    full_name: patient.full_name,
    cpf: patient.cpf,
    cns: patient.cns ?? "",
    birth_date: patient.birth_date,
    sex: patient.sex,
    phone: patient.phone ?? "",
    email: patient.email ?? "",
    street: patient.address?.street ?? "",
    number: patient.address?.number ?? "",
    district: patient.address?.district ?? "",
    city: patient.address?.city ?? "",
    state: patient.address?.state ?? "",
    zip_code: patient.address?.zip_code ?? "",
  };
}

const digits = (value: string) => value.replace(/\D/g, "");
const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

export function buildPatientPayload(form: PatientForm): BuildResult {
  const fullName = form.full_name.trim();
  if (fullName === "") return { ok: false, field: "full_name", message: "Informe o nome completo." };

  const cpf = digits(form.cpf);
  if (cpf.length !== 11) return { ok: false, field: "cpf", message: "O CPF deve ter 11 dígitos." };

  const cnsDigits = digits(form.cns);
  if (cnsDigits !== "" && cnsDigits.length !== 15) {
    return { ok: false, field: "cns", message: "O CNS deve ter 15 dígitos." };
  }

  if (form.birth_date === "") {
    return { ok: false, field: "birth_date", message: "Informe a data de nascimento." };
  }

  const sex = form.sex as Sex;
  if (!SEXES.includes(sex)) return { ok: false, field: "sex", message: "Escolha o sexo." };

  const address = buildAddress(form);
  if (!address.ok) return address;

  return {
    ok: true,
    payload: {
      full_name: fullName,
      cpf,
      cns: cnsDigits === "" ? null : cnsDigits,
      birth_date: form.birth_date,
      sex,
      phone: orNull(digits(form.phone)),
      email: orNull(form.email),
      address: address.value,
    },
  };
}

type AddressResult = { ok: true; value: Address | null } | { ok: false; field: PatientFieldName; message: string };

/** Endereço é tudo ou nada: se algum campo foi preenchido, todos são obrigatórios. */
function buildAddress(form: PatientForm): AddressResult {
  const filled = ADDRESS_FIELDS.some((field) => form[field].trim() !== "");
  if (!filled) return { ok: true, value: null };

  const missing = ADDRESS_FIELDS.find((field) => form[field].trim() === "");
  if (missing) {
    return {
      ok: false,
      field: missing,
      message: "Preencha o endereço completo ou deixe todos os campos vazios.",
    };
  }

  return {
    ok: true,
    value: {
      street: form.street.trim(),
      number: form.number.trim(),
      district: form.district.trim(),
      city: form.city.trim(),
      state: form.state.trim().toUpperCase(),
      zip_code: digits(form.zip_code),
    },
  };
}

// Mensagens da API já traduzidas (lib/messages.ts) -> campo do formulário que deve destacá-las.
const FIELD_FOR_MESSAGE: Record<string, PatientFieldName> = {
  "CPF inválido.": "cpf",
  "Já existe um paciente cadastrado com este CPF.": "cpf",
  "O CPF não pode ser alterado.": "cpf",
  "O CNS deve ter 15 dígitos.": "cns",
  "A data de nascimento não pode estar no futuro.": "birth_date",
  "Informe o nome completo.": "full_name",
};

/** Qual campo deve mostrar esta mensagem de erro. Mensagem sem campo conhecido devolve null. */
export function fieldForMessage(message: string): PatientFieldName | null {
  return FIELD_FOR_MESSAGE[message] ?? null;
}
