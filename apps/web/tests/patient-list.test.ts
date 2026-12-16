import { describe, expect, it } from "vitest";
import { patientListApiQuery, patientListKey } from "../lib/patient-list";

describe("consulta da lista de pacientes", () => {
  it("remove espaços da busca", () => {
    expect(patientListApiQuery({ q: "  Ana  ", situacao: "todos", page: 1 }).q).toBe("Ana");
  });

  it("envia busca vazia como string vazia", () => {
    expect(patientListApiQuery({ q: "", situacao: "todos", page: 1 }).q).toBe("");
  });

  it("filtra só ativos quando a situação é ativos", () => {
    expect(patientListApiQuery({ q: "", situacao: "ativos", page: 1 }).active).toBe(true);
  });

  it("não filtra por situação quando a escolha é todos", () => {
    expect(patientListApiQuery({ q: "", situacao: "todos", page: 1 }).active).toBeUndefined();
  });

  it("calcula o offset da página 3 com 20 itens por página", () => {
    expect(patientListApiQuery({ q: "", situacao: "todos", page: 3 })).toMatchObject({ limit: 20, offset: 40 });
  });

  it("trata página inválida como a primeira", () => {
    expect(patientListApiQuery({ q: "", situacao: "todos", page: 0 }).offset).toBe(0);
  });

  it("gera a mesma chave para entradas equivalentes", () => {
    expect(patientListKey({ q: " Ana", situacao: "ativos", page: 1 })).toEqual(
      patientListKey({ q: "Ana", situacao: "ativos", page: 1 }),
    );
  });

  it("gera chave diferente para outra página", () => {
    expect(patientListKey({ q: "", situacao: "todos", page: 2 })).not.toEqual(
      patientListKey({ q: "", situacao: "todos", page: 1 }),
    );
  });
});
