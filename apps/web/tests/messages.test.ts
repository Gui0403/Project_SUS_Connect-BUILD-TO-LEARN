import { describe, expect, it } from "vitest";
import { KNOWN_MESSAGES, messageFromDetail, translateApiMessage } from "../lib/messages";

describe("translateApiMessage", () => {
    it("traduz mensagens conhecidas", () => {
        expect(translateApiMessage("Invalid credentials")).toBe("E-mail ou senha incorretos.");
        expect(translateApiMessage("CPF already registered")).toBe("Já existe um paciente cadastrado com este CPF.");
    });

    it("devolve o texto original quando não conhece (nunca esconde um erro)", () => {
        expect(translateApiMessage("Something new")).toBe("Something new");
    });

    it("traduz as mensagens com número", () => {
        expect(translateApiMessage("Password must have at least 10 characters")).toBe(
            "A senha deve ter pelo menos 10 caracteres.",
        );
        expect(translateApiMessage("Password must have at most 128 characters")).toBe(
            "A senha deve ter no máximo 128 caracteres.",
        );
    });

    it("toda tradução é diferente do original e termina com ponto", () => {
        for (const message of KNOWN_MESSAGES) {
            const translated = translateApiMessage(message);
            expect(translated === message).toBe(false);
            expect(translated.endsWith(".")).toBe(true);
        }
    });
});

describe("messageFromDetail", () => {
    it("traduz quando o detail é um texto", () => {
        expect(messageFromDetail("Patient not found")).toBe("Paciente não encontrado.");
    });

    it("devolve uma mensagem genérica para a lista de erros de validação do Pydantic", () => {
        expect(messageFromDetail([{ msg: "Field required", loc: ["body", "cpf"] }])).toBe("Verifique os campos informados.");
    });

    it("usa o fallback quando não há detail", () => {
        expect(messageFromDetail(undefined)).toBe("Não foi possível concluir a operação.");
        expect(messageFromDetail(null, "Falhou")).toBe("Falhou");
        expect(messageFromDetail([])).toBe("Não foi possível concluir a operação.");
    });
});