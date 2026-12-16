import { describe, expect, it } from "vitest";
import { can } from "../lib/permissions";

describe("permissões da interface (espelho da API)", () => {
  it("todos veem o dashboard", () => {
    expect(can("ADMIN", "dashboard.view")).toBe(true);
    expect(can("DOCTOR", "dashboard.view")).toBe(true);
    expect(can("RECEPTIONIST", "dashboard.view")).toBe(true);
  });

  it("administrador não vê nem edita pacientes", () => {
    expect(can("ADMIN", "patients.read")).toBe(false);
    expect(can("ADMIN", "patients.write")).toBe(false);
  });

  it("médico e recepção leem e editam pacientes", () => {
    expect(can("DOCTOR", "patients.read")).toBe(true);
    expect(can("RECEPTIONIST", "patients.write")).toBe(true);
  });

  it("só a recepção desativa paciente", () => {
    expect(can("RECEPTIONIST", "patients.deactivate")).toBe(true);
    expect(can("DOCTOR", "patients.deactivate")).toBe(false);
  });

  it("recepção agenda, mas só o médico conclui atendimento", () => {
    expect(can("RECEPTIONIST", "appointments.write")).toBe(true);
    expect(can("RECEPTIONIST", "appointments.complete")).toBe(false);
    expect(can("DOCTOR", "appointments.complete")).toBe(true);
  });

  it("prontuário é só do médico", () => {
    expect(can("DOCTOR", "records.write")).toBe(true);
    expect(can("RECEPTIONIST", "records.read")).toBe(false);
  });

  it("recepção anexa exame, mas não vê exame", () => {
    expect(can("RECEPTIONIST", "exams.attach")).toBe(true);
    expect(can("RECEPTIONIST", "exams.read")).toBe(false);
    expect(can("DOCTOR", "exams.read")).toBe(true);
  });
});

describe("permissões de vacinas e prescrições (só médico)", () => {
    it("médico lê e escreve vacinas e prescrições", () => {
        for (const action of ["vaccines.read", "vaccines.write", "prescriptions.read", "prescriptions.write"] as const) {
            expect(can("DOCTOR", action)).toBe(true);
        }
    });

    it("recepção e administrador não acessam vacinas nem prescrições", () => {
        for (const role of ["RECEPTIONIST", "ADMIN"] as const) {
            for (const action of ["vaccines.read", "vaccines.write", "prescriptions.read", "prescriptions.write"] as const) {
                expect(can(role, action)).toBe(false);
            }
        }
    });
});

describe("reativar paciente", () => {
    it("só a recepção reativa paciente (matriz 7.4)", () => {
        expect(can("RECEPTIONIST", "patients.reactivate")).toBe(true);
        expect(can("DOCTOR", "patients.reactivate")).toBe(false);
        expect(can("ADMIN", "patients.reactivate")).toBe(false);
    });
});
