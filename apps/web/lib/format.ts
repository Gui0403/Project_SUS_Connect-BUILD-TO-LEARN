// Formatação para exibição. A API guarda CPF, CNS e telefone só com dígitos; a tela mostra com máscara.
import type { Sex } from "./types";

export const SEX_LABELS: Record<Sex, string> = {
  F: "Feminino",
  M: "Masculino",
  OTHER: "Outro",
};

const onlyDigits = (value: string) => value.replace(/\D/g, "");

/** 12345678901 -> 123.456.789-01. Se não tiver 11 dígitos, devolve o valor original. */
export function formatCpf(value: string): string {
  const digits = onlyDigits(value);
  if (digits.length !== 11) return value;
  return digits.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
}

/** 15 dígitos -> 123 4567 8901 2345. */
export function formatCns(value: string): string {
  const digits = onlyDigits(value);
  if (digits.length !== 15) return value;
  return digits.replace(/^(\d{3})(\d{4})(\d{4})(\d{4})$/, "$1 $2 $3 $4");
}

/** 67999990000 -> (67) 99999-0000; 6733330000 -> (67) 3333-0000. */
export function formatPhone(value: string): string {
  const digits = onlyDigits(value);
  if (digits.length === 11) return digits.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
  if (digits.length === 10) return digits.replace(/^(\d{2})(\d{4})(\d{4})$/, "($1) $2-$3");
  return value;
}

/** 79002000 -> 79002-000. */
export function formatZip(value: string): string {
  const digits = onlyDigits(value);
  if (digits.length !== 8) return value;
  return digits.replace(/^(\d{5})(\d{3})$/, "$1-$2");
}

/** AAAA-MM-DD -> DD/MM/AAAA. */
export function formatDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : iso;
}

/** Idade em anos completos na data de hoje (ou na data informada). */
export function ageFromBirthDate(iso: string, today: Date = new Date()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  let age = today.getFullYear() - year;
  const birthdayPassed =
    today.getMonth() + 1 > month || (today.getMonth() + 1 === month && today.getDate() >= day);
  if (!birthdayPassed) age -= 1;
  return age;
}
