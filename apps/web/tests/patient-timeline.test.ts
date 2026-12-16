import { describe, expect, it } from "vitest";
import { buildTimeline, timelineActions, type TimelineSources } from "../lib/patient-timeline";
import type { Appointment, Exam, Prescription, Vaccine } from "../lib/types";

const PATIENT = "11111111-1111-4111-8111-111111111111";
const DOCTOR = "22222222-2222-4222-8222-222222222222";

const appointment: Appointment = {
  id: "a1",
  patient_id: PATIENT,
  doctor_id: DOCTOR,
  scheduled_at: "2030-01-15T14:00:00Z", // 10:00 em Cuiabá
  status: "COMPLETED",
  reason: "Dor de cabeça",
};

const exam: Exam = {
  id: "e1",
  patient_id: PATIENT,
  appointment_id: null,
  name: "Hemograma",
  performed_at: "2030-01-10",
  file_name: "hemograma.pdf",
  content_type: "application/pdf",
  size_bytes: 1000,
  sha256: "abc",
  created_at: "2030-01-10T09:00:00Z",
};

const vaccine: Vaccine = {
  id: "v1",
  patient_id: PATIENT,
  vaccine_name: "Influenza",
  dose: "Dose única",
  lot_number: null,
  applied_at: "2030-01-01",
  recorded_by: DOCTOR,
  created_at: "2030-01-01T08:00:00Z",
};

const prescription: Prescription = {
  id: "p1",
  appointment_id: "a1",
  patient_id: PATIENT,
  doctor_id: DOCTOR,
  created_at: "2030-01-15T15:00:00Z",
  items: [
    { id: "i1", medication: "Paracetamol", dosage: "500 mg", frequency: "8/8h", duration: "3 dias", instructions: null },
    { id: "i2", medication: "Soro", dosage: "1 ampola", frequency: "1x", duration: "1 dia", instructions: null },
  ],
};

function sources(overrides: Partial<TimelineSources> = {}): TimelineSources {
  return {
    appointments: [appointment],
    exams: [exam],
    vaccines: [vaccine],
    prescriptions: [prescription],
    doctorNames: { [DOCTOR]: "Dra. Ana Demo" },
    ...overrides,
  };
}

describe("linha do tempo do paciente", () => {
  it("junta os tipos de registro em ordem do mais recente para o mais antigo", () => {
    const kinds = buildTimeline(sources()).map((event) => event.kind);
    expect(kinds).toEqual(["prescricao", "atendimento", "exame", "vacina"]);
  });

  it("converte o horário do atendimento para o horário de Cuiabá", () => {
    const event = buildTimeline(sources()).find((e) => e.kind === "atendimento");
    expect(event?.at).toBe("2030-01-15T10:00");
  });

  it("registros só com data usam meia-noite, sem trocar o dia", () => {
    const event = buildTimeline(sources()).find((e) => e.kind === "exame");
    expect(event?.at).toBe("2030-01-10T00:00");
  });

  it("o atendimento mostra o nome do profissional e o motivo", () => {
    const event = buildTimeline(sources()).find((e) => e.kind === "atendimento");
    expect(event?.title).toBe("Atendimento");
    expect(event?.detail).toBe("Dra. Ana Demo · Dor de cabeça");
    expect(event?.href).toBe("/atendimentos/a1");
  });

  it("a prescrição informa a quantidade de medicamentos", () => {
    const event = buildTimeline(sources()).find((e) => e.kind === "prescricao");
    expect(event?.detail).toBe("2 medicamentos");
  });

  it("exames não aparecem quando o usuário não pode vê-los", () => {
    const kinds = buildTimeline(sources({ exams: null })).map((event) => event.kind);
    expect(kinds).not.toContain("exame");
  });

  it("vacinas não aparecem quando o usuário não pode vê-las", () => {
    const kinds = buildTimeline(sources({ vaccines: null })).map((event) => event.kind);
    expect(kinds).not.toContain("vacina");
  });

  it("prescrições não aparecem quando o usuário não pode vê-las", () => {
    const kinds = buildTimeline(sources({ prescriptions: null })).map((event) => event.kind);
    expect(kinds).not.toContain("prescricao");
  });

  it("sem nenhum registro, a linha do tempo fica vazia", () => {
    const timeline = buildTimeline({
      appointments: [],
      exams: [],
      vaccines: [],
      prescriptions: [],
      doctorNames: {},
    });
    expect(timeline).toEqual([]);
  });
});

describe("atalhos da linha do tempo por papel", () => {
  it("recepção vê o atalho para anexar e ver exames", () => {
    const labels = timelineActions(PATIENT, "RECEPTIONIST").map((action) => action.label);
    expect(labels).toEqual(["Gerenciar exames"]);
  });

  it("recepção não vê atalhos de vacinas nem de prescrições", () => {
    const hrefs = timelineActions(PATIENT, "RECEPTIONIST").map((action) => action.href);
    expect(hrefs.some((href) => href.includes("vacinas") || href.includes("prescricoes"))).toBe(false);
  });

  it("médica vê os atalhos de exames, vacinas e prescrições", () => {
    const labels = timelineActions(PATIENT, "DOCTOR").map((action) => action.label);
    expect(labels).toEqual(["Gerenciar exames", "Gerenciar vacinas", "Ver prescrições"]);
  });

  it("o atalho aponta para a tela do paciente correspondente", () => {
    const hrefs = timelineActions(PATIENT, "DOCTOR").map((action) => action.href);
    expect(hrefs).toContain(`/pacientes/${PATIENT}/exames`);
  });
});

describe("status do atendimento na linha do tempo", () => {
  it("guarda o status do atendimento para mostrar o badge", () => {
    const [event] = buildTimeline({
      appointments: [appointment],
      exams: null,
      vaccines: null,
      prescriptions: null,
      doctorNames: { [DOCTOR]: "Dra. Ana" },
    });
    expect(event.status).toBe("COMPLETED");
  });
});
