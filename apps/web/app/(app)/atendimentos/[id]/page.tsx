import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cancelAppointmentAction, completeAppointmentAction } from "../actions";
import { StatusBadge } from "@/components/appointments/status-badge";
import { Alert } from "@/components/ui/alert";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ApiError, apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { formatClinicDateTime } from "@/lib/datetime";
import { namesById } from "@/lib/lookup";
import { firstParam } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import type { Appointment, MedicalRecord } from "@/lib/types";
import { isUuid } from "@/lib/uuid";

type Params = { id: string };
type SearchParams = { [key: string]: string | string[] | undefined };

export default async function AtendimentoDetalhePage(props: { params: Promise<Params>; searchParams: Promise<SearchParams> }) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  if (!isUuid(params.id)) notFound();
  const user = await getCurrentUser();
  if (!can(user.role, "appointments.read")) redirect("/");

  let appointment: Appointment;
  try {
    appointment = await apiFetch<Appointment>(`/appointments/${params.id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const [names, record] = await Promise.all([
    namesById("patients", [appointment.patient_id]).then(async (p) => ({
      ...p,
      ...(await namesById("doctors", [appointment.doctor_id])),
    })),
    apiFetch<MedicalRecord>(`/appointments/${appointment.id}/medical-record`).catch((error) => {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }),
  ]);

  const isScheduled = appointment.status === "SCHEDULED";
  const isDoctorOfAppointment = user.role === "DOCTOR" && user.doctor_id === appointment.doctor_id;
  const canEdit = can(user.role, "appointments.write") && isScheduled;
  const canComplete = can(user.role, "appointments.complete") && isScheduled && isDoctorOfAppointment;
  const canCancel = can(user.role, "appointments.write") && isScheduled;
  const canSeeRecord = can(user.role, "records.read");
  const canPrescribe = can(user.role, "prescriptions.write") && isScheduled && isDoctorOfAppointment;
  const erro = firstParam(searchParams.erro);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/atendimentos" className="text-sm text-teal-700 hover:underline">
          ← Atendimentos
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">Atendimento</h1>
          <StatusBadge status={appointment.status} />
        </div>
      </div>

      {erro ? <Alert tone="error">{erro}</Alert> : null}

      <Card className="grid gap-4 md:grid-cols-2">
        <Info label="Paciente">
          <Link href={`/pacientes/${appointment.patient_id}`} className="text-teal-700 hover:underline">
            {names[appointment.patient_id]}
          </Link>
        </Info>
        <Info label="Profissional">{names[appointment.doctor_id]}</Info>
        <Info label="Data e hora">{formatClinicDateTime(appointment.scheduled_at)}</Info>
        <Info label="Motivo">{appointment.reason}</Info>
      </Card>

      <div className="flex flex-wrap gap-3">
        {canEdit ? (
          <Link
            href={`/atendimentos/${appointment.id}/editar`}
            className="inline-flex items-center rounded-md bg-white px-4 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"
          >
            Editar
          </Link>
        ) : null}
        {canSeeRecord ? (
          <Link
            href={`/atendimentos/${appointment.id}/prontuario`}
            className="inline-flex items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            {record ? "Ver prontuário" : isDoctorOfAppointment && isScheduled ? "Registrar prontuário" : "Ver prontuário"}
          </Link>
        ) : null}
        {canPrescribe ? (
          <Link
            href={`/atendimentos/${appointment.id}/prescricao`}
            className="inline-flex items-center rounded-md bg-white px-4 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"
          >
            Prescrever
          </Link>
        ) : null}
        {canComplete ? (
          <form action={completeAppointmentAction.bind(null, appointment.id)}>
            <ConfirmButton
              label="Concluir atendimento"
              title="Concluir este atendimento?"
              description="Depois de concluído, o atendimento não pode ser cancelado nem editado."
              confirmLabel="Concluir"
              variant="primary"
            />
          </form>
        ) : null}
        {canCancel ? (
          <form action={cancelAppointmentAction.bind(null, appointment.id)}>
            <ConfirmButton
              label="Cancelar"
              title="Cancelar este atendimento?"
              description="O atendimento fica marcado como cancelado. Essa ação não pode ser desfeita pela tela."
              confirmLabel="Cancelar atendimento"
            />
          </form>
        ) : null}
      </div>
    </div>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-sm text-slate-900">{children}</p>
    </div>
  );
}
