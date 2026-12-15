// Campos do agendamento, usados na criação e na edição. Não é client component: o formulário é um server action.
import { Field } from "@/components/ui/field";
import { TextArea } from "@/components/ui/textarea";
import { utcIsoToLocalInput } from "@/lib/datetime";
import type { Appointment, Doctor } from "@/lib/types";

type Props = {
  patientId: string;
  doctors: Doctor[];
  initial?: Pick<Appointment, "doctor_id" | "scheduled_at" | "reason"> | null;
};

const SELECT_CLASS =
  "block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-600";

export function AppointmentFields({ patientId, doctors, initial }: Props) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <input type="hidden" name="patient_id" value={patientId} />

      <div className="space-y-1">
        <label htmlFor="doctor_id" className="block text-sm font-medium text-slate-700">
          Profissional
        </label>
        <select id="doctor_id" name="doctor_id" defaultValue={initial?.doctor_id ?? ""} required className={SELECT_CLASS}>
          <option value="">Selecione</option>
          {doctors.map((doctor) => (
            <option key={doctor.id} value={doctor.id}>
              {doctor.full_name} — {doctor.specialty}
            </option>
          ))}
        </select>
      </div>

      <Field
        label="Data e hora"
        name="scheduled_at"
        type="datetime-local"
        defaultValue={initial ? utcIsoToLocalInput(initial.scheduled_at) : ""}
        required
        hint="Horário de Cuiabá."
      />

      <div className="md:col-span-2">
        <TextArea label="Motivo" name="reason" rows={3} maxLength={500} defaultValue={initial?.reason ?? ""} required />
      </div>
    </div>
  );
}
