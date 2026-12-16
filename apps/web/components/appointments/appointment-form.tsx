"use client";

// Formulário de agendamento (criar e editar). Mostra o erro de cada campo antes do envio.
// Quando não há erro, o envio segue normalmente para a server action.
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { TextArea } from "@/components/ui/textarea";
import { type AppointmentFormErrors, REASON_MAX_LENGTH, validateAppointmentForm } from "@/lib/appointment-form";
import { utcIsoToLocalInput } from "@/lib/datetime";
import type { Appointment, Doctor } from "@/lib/types";

type Props = {
  action: (formData: FormData) => Promise<void>;
  patientId: string;
  doctors: Doctor[];
  initial?: Pick<Appointment, "doctor_id" | "scheduled_at" | "reason"> | null;
  submitLabel: string;
};

const SELECT_CLASS =
  "block w-full rounded-md border bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-600";

export function AppointmentForm({ action, patientId, doctors, initial, submitLabel }: Props) {
  const [errors, setErrors] = useState<AppointmentFormErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const found = validateAppointmentForm({
      doctor_id: String(data.get("doctor_id") ?? ""),
      scheduled_at: String(data.get("scheduled_at") ?? ""),
      reason: String(data.get("reason") ?? ""),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) event.preventDefault();
  }

  return (
    <form action={action} onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <input type="hidden" name="patient_id" value={patientId} />

        <div className="space-y-1">
          <label htmlFor="doctor_id" className="block text-sm font-medium text-slate-700">
            Profissional
          </label>
          <select
            id="doctor_id"
            name="doctor_id"
            defaultValue={initial?.doctor_id ?? ""}
            aria-invalid={errors.doctor_id ? true : undefined}
            className={`${SELECT_CLASS} ${errors.doctor_id ? "border-red-400" : "border-slate-300"}`}
          >
            <option value="">Selecione</option>
            {doctors.map((doctor) => (
              <option key={doctor.id} value={doctor.id}>
                {doctor.full_name} — {doctor.specialty}
              </option>
            ))}
          </select>
          {errors.doctor_id ? <p className="text-sm text-red-600">{errors.doctor_id}</p> : null}
        </div>

        <Field
          label="Data e hora"
          name="scheduled_at"
          type="datetime-local"
          defaultValue={initial ? utcIsoToLocalInput(initial.scheduled_at) : ""}
          error={errors.scheduled_at ?? null}
          hint="Horário de Cuiabá."
        />

        <div className="md:col-span-2">
          <TextArea
            label="Motivo"
            name="reason"
            rows={3}
            maxLength={REASON_MAX_LENGTH}
            defaultValue={initial?.reason ?? ""}
            error={errors.reason ?? null}
          />
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  );
}
