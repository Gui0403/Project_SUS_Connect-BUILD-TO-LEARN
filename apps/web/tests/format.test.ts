import { describe, expect, it } from "vitest";
import { ageFromBirthDate, formatCns, formatCpf, formatDate, formatPhone, formatZip } from "../lib/format";

describe("formatação", () => {
  it("CPF ganha máscara e CPF incompleto volta como veio", () => {
    expect(formatCpf("12345678901")).toBe("123.456.789-01");
    expect(formatCpf("1234")).toBe("1234");
  });

  it("CNS com 15 dígitos ganha espaços", () => {
    expect(formatCns("123456789012345")).toBe("123 4567 8901 2345");
    expect(formatCns("123")).toBe("123");
  });

  it("telefone com 11 ou 10 dígitos", () => {
    expect(formatPhone("67999990000")).toBe("(67) 99999-0000");
    expect(formatPhone("6733330000")).toBe("(67) 3333-0000");
    expect(formatPhone("123")).toBe("123");
  });

  it("CEP e data", () => {
    expect(formatZip("79002000")).toBe("79002-000");
    expect(formatDate("1985-04-12")).toBe("12/04/1985");
    expect(formatDate("data estranha")).toBe("data estranha");
  });
});

describe("idade", () => {
  const today = new Date(2026, 11, 15); // 15/12/2026

  it("conta anos completos", () => {
    expect(ageFromBirthDate("1985-04-12", today)).toBe(41);
  });

  it("não conta o ano se o aniversário ainda não chegou", () => {
    expect(ageFromBirthDate("1985-12-20", today)).toBe(40);
  });

  it("no dia do aniversário já conta o ano", () => {
    expect(ageFromBirthDate("1985-12-15", today)).toBe(41);
  });

  it("data inválida devolve null", () => {
    expect(ageFromBirthDate("x", today)).toBeNull();
  });
});
