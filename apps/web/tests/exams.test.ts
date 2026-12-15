import { describe, expect, it } from "vitest";
import { EXAM_MAX_BYTES, formatBytes, validateExamFile } from "../lib/exams";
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
