import type { AuditAction } from "./audit";
// Tipos que espelham o que a API devolve. Mantidos à mão e pequenos: a API é a fonte da verdade.

export type Role = "ADMIN" | "DOCTOR" | "RECEPTIONIST";

export type User = {
    id: string;
    email: string;
    full_name: string;
    role: Role;
    doctor_id: string | null;
    active: boolean;
    must_change_password: boolean;
};

export type Sex = "F" | "M" | "OTHER";

export type Address = {
    street: string;
    number: string;
    district: string;
    city: string;
    state: string;
    zip_code: string;
};

export type Patient = {
    id: string;
    full_name: string;
    cpf: string;
    cns: string | null;
    birth_date: string; // AAAA-MM-DD
    sex: Sex;
    phone: string | null;
    email: string | null;
    address: Address | null;
    active: boolean;
};

/** Resposta paginada de qualquer listagem da API: {items, total, limit, offset}. */
export type Page<T> = {
    items: T[];
    total: number;
    limit: number;
    offset: number;
};

export type DashboardSummary = {
    patients: { active: number; inactive: number };
    appointments: { scheduled: number; completed: number; cancelled: number; upcoming: number };
};

export type AppointmentStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED";

export type Appointment = {
  id: string;
  patient_id: string;
  doctor_id: string;
  scheduled_at: string; // ISO 8601 em UTC
  status: AppointmentStatus;
  reason: string;
};

export type Doctor = {
  id: string;
  full_name: string;
  license_number: string;
  license_state: string;
  specialty: string;
  active: boolean;
};

export type Addendum = {
  id: string;
  author_id: string;
  text: string;
  created_at: string;
};

export type MedicalRecord = {
  id: string;
  appointment_id: string;
  patient_id: string;
  anamnesis: string;
  diagnosis: string;
  cid10_code: string | null;
  conduct: string;
  created_at: string;
  addenda: Addendum[];
};

export type Exam = {
  id: string;
  patient_id: string;
  appointment_id: string | null;
  name: string;
  performed_at: string; // AAAA-MM-DD
  file_name: string;
  content_type: string;
  size_bytes: number;
  sha256: string;
  created_at: string;
};

export type Vaccine = {
  id: string;
  patient_id: string;
  vaccine_name: string;
  dose: string;
  lot_number: string | null;
  applied_at: string; // aaaa-mm-dd
  recorded_by: string;
  created_at: string;
};

export type PrescriptionItem = {
  id: string;
  medication: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string | null;
};

export type Prescription = {
  id: string;
  appointment_id: string;
  patient_id: string;
  doctor_id: string;
  created_at: string;
  items: PrescriptionItem[];
};

export type AuditLog = {
  id: string;
  actor_id: string | null;
  actor_role: Role | null;
  action: AuditAction;
  resource_type: string;
  resource_id: string | null;
  patient_id: string | null;
  occurred_at: string; // ISO 8601 em UTC
  ip_address: string | null;
};

export type UserAccount = {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  doctor_id: string | null;
  active: boolean;
  must_change_password: boolean;
};
