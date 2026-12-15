import { describe, expect, it } from "vitest";
import { PAGE_SIZE, firstParam, listHref, offsetFor, pageCount, parsePage, rangeLabel } from "../lib/pagination";

describe("paginação", () => {
  it("página inválida vira a 1", () => {
    expect(parsePage(undefined)).toBe(1);
    expect(parsePage("abc")).toBe(1);
    expect(parsePage("0")).toBe(1);
    expect(parsePage("-3")).toBe(1);
    expect(parsePage("3")).toBe(3);
  });

  it("offset da página", () => {
    expect(offsetFor(1)).toBe(0);
    expect(offsetFor(3)).toBe(2 * PAGE_SIZE);
  });

  it("número de páginas nunca é zero", () => {
    expect(pageCount(0)).toBe(1);
    expect(pageCount(20)).toBe(1);
    expect(pageCount(21)).toBe(2);
  });

  it("link da página mantém a busca e omite a página 1", () => {
    expect(listHref("/pacientes", { q: "Maria" }, 1)).toBe("/pacientes?q=Maria");
    expect(listHref("/pacientes", { q: "Maria" }, 2)).toBe("/pacientes?q=Maria&page=2");
    expect(listHref("/pacientes", { q: "  " }, 1)).toBe("/pacientes");
    expect(listHref("/pacientes", {}, 3)).toBe("/pacientes?page=3");
  });

  it("texto do intervalo", () => {
    expect(rangeLabel(0, 0)).toBe("Nenhum resultado");
    expect(rangeLabel(45, 20)).toBe("21–40 de 45");
    expect(rangeLabel(45, 40)).toBe("41–45 de 45");
  });

  it("firstParam pega o primeiro valor quando vem lista", () => {
    expect(firstParam(["a", "b"])).toBe("a");
    expect(firstParam("x")).toBe("x");
    expect(firstParam(undefined)).toBeUndefined();
  });
});
