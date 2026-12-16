import { describe, expect, it } from "vitest";
import { EXAM_MAX_BYTES, formatBytes, validateExamFile, validateExamForm } from "../lib/exams";
import { formatDateOnly } from "../lib/datetime";

describe("validateExamFile", () => {
  it("aceita PDF, PNG e JPEG dentro do limite", () => {
    expect(validateExamFile({ size: 1000, type: "application/pdf" })).toBeNull();
    expect(validateExamFile({ size: 1000, type: "image/png" })).toBeNull();
    expect(validateExamFile({ size: 1000, type: "image/jpeg" })).toBeNull();
  });

  it("rejeita quando não há arquivo ou ele está vazio", () => {
    expect(validateExamFile(null)).toBe("Escolha um arquivo.");
    expect(validateExamFile({ size: 0, type: "application/pdf" })).toBe("Escolha um arquivo.");
  });

  it("rejeita arquivo acima de 10 MB", () => {
    expect(validateExamFile({ size: EXAM_MAX_BYTES + 1, type: "application/pdf" })).toBe(
      "O arquivo passa do limite de 10 MB.",
    );
  });

  it("rejeita tipo fora da lista", () => {
    expect(validateExamFile({ size: 10, type: "application/zip" })).toBe("Envie um PDF, PNG ou JPEG.");
  });
});

describe("formatBytes", () => {
  it("formata em B, KB e MB", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2 KB");
    expect(formatBytes(3 * 1024 * 1024)).toBe("3.0 MB");
  });
});

describe("formatDateOnly", () => {
  it("converte aaaa-mm-dd em dd/mm/aaaa sem deslocar o dia", () => {
    expect(formatDateOnly("2026-12-20")).toBe("20/12/2026");
  });
});

describe("validateExamForm", () => {
  const valid = { name: "Hemograma", performed_at: "2030-01-10", file: { size: 1000, type: "application/pdf" } };

  it("aceita nome, data e arquivo válidos", () => {
    expect(validateExamForm(valid)).toEqual({});
  });

  it("exige o nome do exame, sem aceitar só espaços", () => {
    expect(validateExamForm({ ...valid, name: "   " })).toEqual({ name: "Informe o nome do exame." });
  });

  it("recusa nome com mais de 200 caracteres", () => {
    expect(validateExamForm({ ...valid, name: "a".repeat(201) })).toEqual({
      name: "O nome pode ter no máximo 200 caracteres.",
    });
  });

  it("exige a data de realização", () => {
    expect(validateExamForm({ ...valid, performed_at: "" })).toEqual({
      performed_at: "Informe a data de realização.",
    });
  });

  it("mostra o erro do arquivo sem precisar enviar", () => {
    expect(validateExamForm({ ...valid, file: null })).toEqual({ file: "Escolha um arquivo." });
  });

  it("junta os erros de todos os campos de uma vez", () => {
    expect(validateExamForm({ name: "", performed_at: "", file: null })).toEqual({
      name: "Informe o nome do exame.",
      performed_at: "Informe a data de realização.",
      file: "Escolha um arquivo.",
    });
  });
});
