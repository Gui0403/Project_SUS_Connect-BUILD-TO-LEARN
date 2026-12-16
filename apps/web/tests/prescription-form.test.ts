import { describe, expect, it } from "vitest";
import { readPrescriptionItems } from "../lib/prescription-form";

function reader(values: Record<string, string>) {
    return (key: string) => values[key] ?? "";
}

describe("readPrescriptionItems", () => {
    it("ignora as linhas vazias e mantém a ordem dos preenchidas", () => {
        const result = readPrescriptionItems(
            reader({
                medication_1: "Dipirona 500 mg",
                dosage_1: "1 comprimido",
                frequency_1: "De 6 em 6 horas",
                duration_1: "3 dias",
                medication_3: "Amoxicilina",
                dosage_3: "500 mg",
                frequency_3: "De 8 em 8 horas",
                duration_3: "7 dias",
                instructions_3: "Tomar com alimento",
            }),
        );
        expect(result.error).toBeNull();
        expect(result.items.map((i) => i.medication)).toEqual(["Dipirona 500 mg", "Amoxicilina"]);
        expect(result.items[0].instructions).toBeNull();
        expect(result.items[1].instructions).toBe("Tomar com alimento");
    });

    it("recusa linha parcialmente preenchida e diz qual é", () => {
        const result = readPrescriptionItems(reader({ medication_2: "Dipirona", dosage_2: "" }));
        expect(result.items).toEqual([]);
        expect(result.error).toBe("Preencha medicamento, dose, frequência e duração do item 2.");
    });

    it("exige pelo menos um medicamento", () => {
        expect(readPrescriptionItems(reader({})).error).toBe("Informe pelo menos um medicamento.");
    });

    it("tira espaços nas pontas", () => {
        const result = readPrescriptionItems(
            reader({ medication_1: "  Dipirona  ", dosage_1: " 1 ", frequency_1: " 6h ", duration_1: " 3d " }),
        );
        expect(result.items[0]).toEqual({ medication: "Dipirona", dosage: "1", frequency: "6h", duration: "3d", instructions: null });
    });
});
