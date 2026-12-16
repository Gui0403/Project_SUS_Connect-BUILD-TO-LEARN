// Fonte única dos links do painel e dos filtros das listas de pacientes e atendimentos.
// Painel e listas precisam usar exatamente os mesmos valores, senão um cartão abre uma lista diferente.

export type PatientSituacao = "todos" | "ativos" | "inativos";

export type AppointmentFiltro = "todos" | "agendados" | "proximos" | "concluidos" | "cancelados";

const APPOINTMENT_HREFS: Record<AppointmentFiltro, string> = {
  todos: "/atendimentos",
  agendados: "/atendimentos?status=SCHEDULED",
  proximos: "/atendimentos?status=SCHEDULED&proximos=1",
  concluidos: "/atendimentos?status=COMPLETED",
  cancelados: "/atendimentos?status=CANCELLED",
};

export function appointmentsHref(filtro: AppointmentFiltro): string {
  return APPOINTMENT_HREFS[filtro];
}

export function patientsHref(situacao: PatientSituacao): string {
  return situacao === "todos" ? "/pacientes" : `/pacientes?situacao=${situacao}`;
}

/** Valor do parâmetro `active` enviado à API. `undefined` significa sem filtro. */
export function apiActiveParam(situacao: PatientSituacao): boolean | undefined {
  if (situacao === "ativos") return true;
  if (situacao === "inativos") return false;
  return undefined;
}

/** Lê a situação da URL. Valor desconhecido vira "todos". */
export function parsePatientSituacao(value: string | undefined): PatientSituacao {
  return value === "ativos" || value === "inativos" ? value : "todos";
}

/** Início do recorte "próximos atendimentos": o instante atual em UTC, ou nada. */
export function upcomingSince(proximos: boolean, now: Date): string | undefined {
  return proximos ? now.toISOString() : undefined;
}
