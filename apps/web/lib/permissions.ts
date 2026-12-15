// Espelho da matriz de permissões da API (docs/architecture.md). Serve só para esconder botões e
// redirecionar telas: quem decide de verdade é a API, que nega por padrão.
import type { Role } from "./types";

export type Action = "dashboard.view" | "patients.read" | "patients.write" | "patients.deactivate";

const MATRIX: Record<Action, Role[]> = {
  "dashboard.view": ["ADMIN", "DOCTOR", "RECEPTIONIST"],
  "patients.read": ["DOCTOR", "RECEPTIONIST"],
  "patients.write": ["DOCTOR", "RECEPTIONIST"],
  "patients.deactivate": ["RECEPTIONIST"],
};

export function can(role: Role, action: Action): boolean {
  return MATRIX[action].includes(role);
}
