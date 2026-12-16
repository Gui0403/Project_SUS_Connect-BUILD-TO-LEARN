import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { addAddendumAction, registerRecordAction } from "../../actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { TextArea } from "@/components/ui/textarea";
import { ApiError, apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { formatClinicDateTime } from "@/lib/datetime";
import { firstParam } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import type { Appointment, MedicalRecord } from "@/lib/types";
import { isUuid } from "@/lib/uuid";

type Params = { id: string };
type SearchParams = { [key: string]: string | string[] | undefined };

export default async function ProntuarioPage(props: { params: Promise<Params>; searchParams: Promise<SearchParams> }) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  if (!isUuid(params.id)) notFound();
  const user = await getCurrentUser();
  // Matriz (architecture.md, 7.4): ver prontuário é de todo médico; registrar e adendar é só do dono.
  if (!can(user.role, "records.read")) redirect("/atendimentos");

  let appointment: Appointment;
  try {
    appointment = await apiFetch<Appointment>(`/appointments/${params.id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const record = await apiFetch<MedicalRecord>(`/appointments/${appointment.id}/medical-record`).catch((error) => {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  });
  const isOwner = user.doctor_id === appointment.doctor_id;
  const erro = firstParam(searchParams.erro);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href={`/atendimentos/${appointment.id}`} className="text-sm text-teal-700 hover:underline">
          ← Voltar ao atendimento
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Prontuário</h1>
        <p className="text-sm text-slate-500">Atendimento de {formatClinicDateTime(appointment.scheduled_at)}</p>
      </div>

      {erro ? <Alert tone="error">{erro}</Alert> : null}

      {record ? (
        <>
          {!isOwner ? (
            <Alert tone="info">Você está lendo o prontuário de outro médico. Somente o médico do atendimento pode alterá-lo.</Alert>
          ) : null}

          <Card className="space-y-4">
            <Section title="Anamnese" text={record.anamnesis} />
            <Section title="Diagnóstico" text={record.diagnosis} />
            {record.cid10_code ? <Section title="CID-10" text={record.cid10_code} /> : null}
            <Section title="Conduta" text={record.conduct} />
          </Card>

          <Card className="space-y-4">
            <h2 className="font-semibold text-slate-900">Adendos</h2>
            <p className="text-xs text-slate-500">
              Adendos complementam o registro original, que não pode ser alterado.
            </p>
            {record.addenda.length === 0 ? (
              <p className="text-sm text-slate-500">Nenhum adendo.</p>
            ) : (
              <ul className="space-y-3">
                {record.addenda.map((addendum) => (
                  <li key={addendum.id} className="rounded-md bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">{formatClinicDateTime(addendum.created_at)}</p>
                    <p className="mt-1 whitespace-pre-line text-sm text-slate-800">{addendum.text}</p>
                  </li>
                ))}
              </ul>
            )}
            {isOwner ? (
              <form action={addAddendumAction.bind(null, appointment.id, record.id)} className="space-y-3">
                <TextArea label="Novo adendo" name="text" rows={3} maxLength={5000} required />
                <div className="flex justify-end">
                  <Button type="submit">Adicionar adendo</Button>
                </div>
              </form>
            ) : null}
          </Card>
        </>
      ) : !isOwner ? (
        <Alert tone="info">Este atendimento ainda não tem prontuário registrado.</Alert>
      ) : appointment.status !== "SCHEDULED" ? (
        <Alert tone="info">
          Este atendimento não está mais agendado. Prontuários só podem ser registrados em atendimentos agendados.
        </Alert>
      ) : (
        <Card>
          <form action={registerRecordAction.bind(null, appointment.id)} className="space-y-4">
            <TextArea label="Anamnese" name="anamnesis" rows={4} maxLength={5000} required />
            <TextArea label="Diagnóstico" name="diagnosis" rows={3} maxLength={2000} required />
            <Field label="CID-10 (opcional)" name="cid10_code" maxLength={10} hint="Ex.: J06.9" />
            <TextArea label="Conduta" name="conduct" rows={4} maxLength={5000} required />
            <div className="flex justify-end">
              <Button type="submit">Registrar prontuário</Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}

function Section({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-500">{title}</p>
      <p className="mt-1 whitespace-pre-line text-sm text-slate-900">{text}</p>
    </div>
  );
}
