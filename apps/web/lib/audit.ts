// Auditoria (tela do ADMIN): rótulos, leitura dos filtros da URL e intervalo de um dia.
// Datas e horas seguem o horário de Cuiabá; a API recebe tudo em UTC.
import { localInputToUtcIso } from "./datetime";
import { isUuid } from "./uuid";

export const AUDIT_ACTIONS = [
  "READ",
  "CREATE",
  "UPDATE",
  "DEACTIVATE",
  "LOGIN_SUCCESS",
  "LOGIN_FAILED",
  "LOGOUT",
  "ACCESS_DENIED",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  READ: "Consulta",
  CREATE: "Criação",
  UPDATE: "Alteração",
  DEACTIVATE: "Desativação",
  LOGIN_SUCCESS: "Login",
  LOGIN_FAILED: "Falha de login",
  LOGOUT: "Saída",
  ACCESS_DENIED: "Acesso negado",
};

export function isAuditAction(value: unknown): value is AuditAction {
  return typeof value === "string" && (AUDIT_ACTIONS as readonly string[]).includes(value);
}

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Início e fim (inclusivo) de um dia no horário de Cuiabá, em UTC. Null se a data não existir. */
export function dayBounds(date: string): { since: string; until: string } | null {
  const match = DATE_ONLY.exec(date);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const calendarDay = new Date(Date.UTC(year, month - 1, day));
  if (calendarDay.toISOString().slice(0, 10) !== date) return null;

  const nextDay = new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
  const since = localInputToUtcIso(`${date}T00:00`);
  const nextStart = localInputToUtcIso(`${nextDay}T00:00`);
  if (!since || !nextStart) return null;
  return { since, until: new Date(Date.parse(nextStart) - 1).toISOString() };
}

export type AuditFilters = {
  action?: AuditAction;
  actor_id?: string;
  patient_id?: string;
  since?: string;
  until?: string;
};

export type AuditParams = {
  acao?: string;
  ator?: string;
  paciente?: string;
  desde?: string;
  ate?: string;
};

/** Converte os parâmetros da URL nos filtros da API. Valor inválido é descartado, nunca enviado. */
export function parseAuditFilters(params: AuditParams): AuditFilters {
  const filters: AuditFilters = {};
  if (isAuditAction(params.acao)) filters.action = params.acao;
  if (params.ator && isUuid(params.ator)) filters.actor_id = params.ator;
  if (params.paciente && isUuid(params.paciente)) filters.patient_id = params.paciente;
  const since = params.desde ? dayBounds(params.desde) : null;
  if (since) filters.since = since.since;
  const until = params.ate ? dayBounds(params.ate) : null;
  if (until) filters.until = until.until;
  return filters;
}

/** Mapa id -> nome, para mostrar quem fez a ação em vez do identificador. */
export function userNamesById(users: Array<{ id: string; full_name: string }>): Map<string, string> {
  return new Map(users.map((user) => [user.id, user.full_name]));
}

/** Texto da coluna "Usuário": nome, traço se não houve ator, ou aviso se o usuário não está na lista. */
export function actorLabel(actorId: string | null, names: Map<string, string>): string {
  if (!actorId) return "—";
  return names.get(actorId) ?? "Usuário não encontrado";
}
