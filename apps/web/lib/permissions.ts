// Espelho da matriz de permissões da API (docs/architecture.md). Serve só para esconder botões e
// redirecionar telas: quem decide de verdade é a API, que nega por padrão.
import type { Role } from "./types";

export type Action =
  | "dashboard.view"
  | "patients.read"
  | "patients.write"
  | "patients.deactivate"
  | "patients.reactivate"
  | "appointments.read"
  | "appointments.write"
  | "appointments.complete"
  | "records.read"
  | "records.write"
  | "exams.attach"
  | "exams.read"
  | "vaccines.read"
  | "vaccines.write"
  | "prescriptions.read"
  | "prescriptions.write"
  | "audit.read"
  | "doctors.manage"
  | "users.manage";

const MATRIX: Record<Action, Role[]> = {
  "dashboard.view": ["ADMIN", "DOCTOR", "RECEPTIONIST"],
  "patients.read": ["DOCTOR", "RECEPTIONIST"],
  "patients.write": ["DOCTOR", "RECEPTIONIST"],
  "patients.deactivate": ["RECEPTIONIST"],
  "patients.reactivate": ["RECEPTIONIST"],
  "appointments.read": ["DOCTOR", "RECEPTIONIST"],
  "appointments.write": ["DOCTOR", "RECEPTIONIST"],
  "appointments.complete": ["DOCTOR"],
  "records.read": ["DOCTOR"],
  "records.write": ["DOCTOR"],
  "exams.attach": ["DOCTOR", "RECEPTIONIST"],
  "exams.read": ["DOCTOR"],
  "vaccines.read": ["DOCTOR"],
  "vaccines.write": ["DOCTOR"],
  "prescriptions.read": ["DOCTOR"],
  "prescriptions.write": ["DOCTOR"],
  "audit.read": ["ADMIN"],
  "doctors.manage": ["ADMIN"],
  "users.manage": ["ADMIN"],
};

export function can(role: Role, action: Action): boolean {
  return MATRIX[action].includes(role);
}
