import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { issuePrescriptionAction } from "../../actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { ApiError, apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { formatClinicDateTime } from "@/lib/datetime";
import { PRESCRIPTION_SLOTS } from "@/lib/prescription-form";
import { firstParam } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import type { Appointment } from "@/lib/types";
import { isUuid } from "@/lib/uuid";

type Params = { id: string };
type SearchParams = { [key: string]: string | string[] | undefined };

export default async function PrescricaoPage(props: { params: Promise<Params>; searchParams: Promise<SearchParams> }) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  if (!isUuid(params.id)) notFound();
  const user = await getCurrentUser();
  if (!can(user.role, "prescriptions.write")) redirect("/atendimentos");

  let appointment: Appointment;
  try {
    appointment = await apiFetch<Appointment>(`/appointments/${params.id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  // Só o médico do atendimento prescreve, e só com o atendimento agendado (a API também confere).
  if (user.doctor_id !== appointment.doctor_id) redirect(`/atendimentos/${appointment.id}`);
  if (appointment.status !== "SCHEDULED") redirect(`/atendimentos/${appointment.id}`);

  const erro = firstParam(searchParams.erro);
  const slots = Array.from({ length: PRESCRIPTION_SLOTS }, (_, i) => i + 1);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link href={`/atendimentos/${appointment.id}`} className="text-sm text-teal-700 hover:underline">
          ← Voltar ao atendimento
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Nova prescrição</h1>
        <p className="text-sm text-slate-500">Atendimento de {formatClinicDateTime(appointment.scheduled_at)}</p>
      </div>

      {erro ? <Alert tone="error">{erro}</Alert> : null}

      <Card className="space-y-6">
        <p className="text-sm text-slate-600">
          Preencha quantos medicamentos precisar (até {PRESCRIPTION_SLOTS} por vez). Linhas vazias são ignoradas.
        </p>
        <form action={issuePrescriptionAction.bind(null, appointment.id)} className="space-y-6">
          {slots.map((slot) => (
            <fieldset key={slot} className="grid gap-4 rounded-md border border-slate-200 p-4 md:grid-cols-2">
              <legend className="px-1 text-sm font-semibold text-slate-700">Medicamento {slot}</legend>
              <Field label="Medicamento" name={`medication_${slot}`} maxLength={200} />
              <Field label="Dose" name={`dosage_${slot}`} maxLength={200} hint="Ex.: 1 comprimido de 500 mg" />
              <Field label="Frequência" name={`frequency_${slot}`} maxLength={200} hint="Ex.: de 6 em 6 horas" />
              <Field label="Duração" name={`duration_${slot}`} maxLength={100} hint="Ex.: 3 dias" />
              <div className="md:col-span-2">
                <Field label="Orientações (opcional)" name={`instructions_${slot}`} maxLength={500} />
              </div>
            </fieldset>
          ))}
          <div className="flex justify-end">
            <Button type="submit">Emitir prescrição</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
