import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { updateAppointmentAction } from "../../actions";
import { AppointmentFields } from "@/components/appointments/appointment-fields";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ApiError, apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { firstParam } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import type { Appointment, Doctor, Page } from "@/lib/types";
import { isUuid } from "@/lib/uuid";

type Params = { id: string };
type SearchParams = { [key: string]: string | string[] | undefined };

export default async function EditarAtendimentoPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  if (!isUuid(params.id)) notFound();
  const user = await getCurrentUser();
  if (!can(user.role, "appointments.write")) redirect("/atendimentos");

  let appointment: Appointment;
  try {
    appointment = await apiFetch<Appointment>(`/appointments/${params.id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  // A API só aceita edição de atendimento agendado; a tela já não oferece o formulário nos demais casos.
  if (appointment.status !== "SCHEDULED") redirect(`/atendimentos/${appointment.id}`);

  const doctors = await apiFetch<Page<Doctor>>("/doctors", { query: { limit: 100, offset: 0 } });
  const erro = firstParam(searchParams.erro);
  const updateWithId = updateAppointmentAction.bind(null, appointment.id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href={`/atendimentos/${appointment.id}`} className="text-sm text-teal-700 hover:underline">
          ← Voltar ao atendimento
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Editar atendimento</h1>
      </div>

      {erro ? <Alert tone="error">{erro}</Alert> : null}

      <Card>
        <form action={updateWithId} className="space-y-6">
          <AppointmentFields patientId={appointment.patient_id} doctors={doctors.items} initial={appointment} />
          <div className="flex justify-end">
            <Button type="submit">Salvar alterações</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
