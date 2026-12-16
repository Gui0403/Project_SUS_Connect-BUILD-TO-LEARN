// Linha do tempo do paciente: junta atendimentos, exames, vacinas e prescrições numa lista só.
// Cada tipo chega já filtrado pelo que o usuário pode ver (null = não pode ver esse tipo).
import { utcIsoToLocalInput } from "./datetime";
import { can } from "./permissions";
import type { Appointment, AppointmentStatus, Exam, Prescription, Role, Vaccine } from "./types";

export type TimelineKind = "atendimento" | "exame" | "vacina" | "prescricao";

export type TimelineEvent = {
  id: string;
  kind: TimelineKind;
  /** Chave de ordenação no horário do consultório: "AAAA-MM-DDTHH:MM". Registros só com data usam 00:00. */
  at: string;
  title: string;
  detail: string;
  href: string;
  /** Só atendimentos: o badge de status (agendado, concluído, cancelado). */
  status?: AppointmentStatus;
};

export type TimelineSources = {
  appointments: Appointment[];
  exams: Exam[] | null;
  vaccines: Vaccine[] | null;
  prescriptions: Prescription[] | null;
  doctorNames: Record<string, string>;
};

const dateOnlyKey = (date: string) => `${date}T00:00`;

function medicationsLabel(count: number): string {
  return count === 1 ? "1 medicamento" : `${count} medicamentos`;
}

export function buildTimeline(sources: TimelineSources): TimelineEvent[] {
  const events: TimelineEvent[] = [];

  for (const a of sources.appointments) {
    events.push({
      id: `atendimento-${a.id}`,
      kind: "atendimento",
      at: utcIsoToLocalInput(a.scheduled_at),
      title: "Atendimento",
      detail: `${sources.doctorNames[a.doctor_id] ?? "—"} · ${a.reason}`,
      href: `/atendimentos/${a.id}`,
      status: a.status,
    });
  }

  for (const exam of sources.exams ?? []) {
    events.push({
      id: `exame-${exam.id}`,
      kind: "exame",
      at: dateOnlyKey(exam.performed_at),
      title: `Exame: ${exam.name}`,
      detail: exam.file_name,
      href: `/exames/${exam.id}/arquivo`,
    });
  }

  for (const vaccine of sources.vaccines ?? []) {
    events.push({
      id: `vacina-${vaccine.id}`,
      kind: "vacina",
      at: dateOnlyKey(vaccine.applied_at),
      title: `Vacina: ${vaccine.vaccine_name}`,
      detail: vaccine.dose,
      href: `/pacientes/${vaccine.patient_id}/vacinas`,
    });
  }

  for (const prescription of sources.prescriptions ?? []) {
    events.push({
      id: `prescricao-${prescription.id}`,
      kind: "prescricao",
      at: utcIsoToLocalInput(prescription.created_at),
      title: "Prescrição",
      detail: medicationsLabel(prescription.items.length),
      href: `/pacientes/${prescription.patient_id}/prescricoes`,
    });
  }

  return events.sort((x, y) => (x.at < y.at ? 1 : x.at > y.at ? -1 : 0));
}

export type TimelineAction = { label: string; href: string };

/** Atalhos da seção, conforme o papel. Exames: quem pode ler ou anexar (a recepção também anexa). */
export function timelineActions(patientId: string, role: Role): TimelineAction[] {
  const actions: TimelineAction[] = [];
  if (can(role, "exams.read") || can(role, "exams.attach")) {
    actions.push({ label: "Gerenciar exames", href: `/pacientes/${patientId}/exames` });
  }
  if (can(role, "vaccines.read")) {
    actions.push({ label: "Gerenciar vacinas", href: `/pacientes/${patientId}/vacinas` });
  }
  if (can(role, "prescriptions.read")) {
    actions.push({ label: "Ver prescrições", href: `/pacientes/${patientId}/prescricoes` });
  }
  return actions;
}
