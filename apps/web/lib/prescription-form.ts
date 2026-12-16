// Formulário de prescrição: 5 linhas de medicamento por envio (a API aceita até 20 itens).
// Linha vazia é ignorada; linha preenchida parcialmente é erro.
export const PRESCRIPTION_SLOTS = 5;

export type PrescriptionItemInput = {
  medication: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string | null;
};

export function readPrescriptionItems(read: (key: string) => string): {
  items: PrescriptionItemInput[];
  error: string | null;
} {
  const items: PrescriptionItemInput[] = [];
  for (let slot = 1; slot <= PRESCRIPTION_SLOTS; slot++) {
    const medication = read(`medication_${slot}`).trim();
    const dosage = read(`dosage_${slot}`).trim();
    const frequency = read(`frequency_${slot}`).trim();
    const duration = read(`duration_${slot}`).trim();
    const instructions = read(`instructions_${slot}`).trim();

    const filled = [medication, dosage, frequency, duration, instructions].some((v) => v !== "");
    if (!filled) continue;
    if (!medication || !dosage || !frequency || !duration) {
      return { items: [], error: `Preencha medicamento, dose, frequência e duração do item ${slot}.` };
    }
    items.push({ medication, dosage, frequency, duration, instructions: instructions || null });
  }
  if (items.length === 0) return { items, error: "Informe pelo menos um medicamento." };
  return { items, error: null };
}
