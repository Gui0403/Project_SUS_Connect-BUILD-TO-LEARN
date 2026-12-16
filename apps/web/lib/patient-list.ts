import { apiActiveParam, type PatientSituacao } from "./dashboard-links";
import { PAGE_SIZE, offsetFor } from "./pagination";

export type PatientListParams = { q: string; situacao: PatientSituacao; page: number };

/** Parâmetros que a API de pacientes recebe. Usado pelo servidor (página inicial) e pelo navegador (busca ao vivo). */
export function patientListApiQuery(params: PatientListParams) {
  return {
    q: params.q.trim(),
    active: apiActiveParam(params.situacao),
    limit: PAGE_SIZE,
    offset: offsetFor(Math.max(1, params.page)),
  };
}

/** Chave do cache do React Query. Entradas equivalentes geram a mesma chave. */
export function patientListKey(params: PatientListParams): readonly unknown[] {
  return ["patients", patientListApiQuery(params)] as const;
}
