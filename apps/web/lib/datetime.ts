// Datas de atendimento. A API guarda e devolve UTC. O consultório fica em Cuiabá (UTC-04:00, sem horário de
// verão desde 2019), então a tela converte nos dois sentidos com esse deslocamento fixo.
//
// Por que não usar o fuso do servidor: o Next roda dentro do Docker, em UTC. Sem essa conversão, um atendimento
// marcado para 14:30 apareceria às 18:30.

export const CLINIC_OFFSET_MINUTES = -240; // UTC-04:00

const LOCAL_INPUT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/** "2026-12-20T14:30" (valor de <input type="datetime-local">) -> "2026-12-20T18:30:00.000Z". */
export function localInputToUtcIso(value: string, offsetMinutes: number = CLINIC_OFFSET_MINUTES): string | null {
  const match = LOCAL_INPUT.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute] = match.map(Number) as [number, number, number, number, number, number];
  const localAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  if (Number.isNaN(localAsUtc)) return null;
  return new Date(localAsUtc - offsetMinutes * 60_000).toISOString();
}

/** Inverso de localInputToUtcIso: prepara o valor do campo de edição. */
export function utcIsoToLocalInput(iso: string, offsetMinutes: number = CLINIC_OFFSET_MINUTES): string {
  const shifted = new Date(new Date(iso).getTime() + offsetMinutes * 60_000);
  return shifted.toISOString().slice(0, 16);
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "20/12/2026 14:30", no horário do consultório. */
export function formatClinicDateTime(iso: string, offsetMinutes: number = CLINIC_OFFSET_MINUTES): string {
  const shifted = new Date(new Date(iso).getTime() + offsetMinutes * 60_000);
  if (Number.isNaN(shifted.getTime())) return iso;
  const day = pad(shifted.getUTCDate());
  const month = pad(shifted.getUTCMonth() + 1);
  const hour = pad(shifted.getUTCHours());
  const minute = pad(shifted.getUTCMinutes());
  return `${day}/${month}/${shifted.getUTCFullYear()} ${hour}:${minute}`;
}

/** Data no formato dd/mm/aaaa a partir de "aaaa-mm-dd" (sem fuso: é uma data de calendário). */
export function formatDateOnly(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return year && month && day ? `${day}/${month}/${year}` : isoDate;
}
