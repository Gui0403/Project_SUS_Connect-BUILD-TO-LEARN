// Regras do formulário de atendimento no cliente. Servem para não mandar envio inútil e mostrar o erro no campo certo.
// A validação de verdade continua na API; a action repete estas checagens como rede de segurança.
import { localInputToUtcIso } from "./datetime";

export const REASON_MAX_LENGTH = 500;

export type AppointmentFormValues = {
  doctor_id: string;
  scheduled_at: string;
  reason: string;
};

export type AppointmentFormErrors = Partial<Record<keyof AppointmentFormValues, string>>;

export function validateAppointmentForm(values: AppointmentFormValues): AppointmentFormErrors {
  const errors: AppointmentFormErrors = {};
  if (!values.doctor_id) errors.doctor_id = "Escolha o profissional.";
  if (localInputToUtcIso(values.scheduled_at) === null) {
    errors.scheduled_at = "Informe a data e a hora do atendimento.";
  }
  const reason = values.reason.trim();
  if (!reason) errors.reason = "Informe o motivo.";
  else if (reason.length > REASON_MAX_LENGTH) {
    errors.reason = `O motivo pode ter no máximo ${REASON_MAX_LENGTH} caracteres.`;
  }
  return errors;
}
