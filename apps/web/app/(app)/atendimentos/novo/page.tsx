import Link from "next/link";
import { redirect } from "next/navigation";
import { scheduleAppointmentAction } from "../actions";
import { AppointmentFields } from "@/components/appointments/appointment-fields";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { firstParam } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import type { Doctor, Page, Patient } from "@/lib/types";
import { isUuid } from "@/lib/uuid";

type SearchParams = { [key: string]: string | string[] | undefined };

export default async function NovoAtendimentoPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser();
  if (!can(user.role, "appointments.write")) redirect("/atendimentos");

  const patientId = firstParam(searchParams.patient_id) ?? "";
  const busca = firstParam(searchParams.q)?.trim() ?? "";
  const erro = firstParam(searchParams.erro);

  // Etapa 1: escolher o paciente (busca). Etapa 2: formulário com o paciente já definido.
  const [patientsPage, doctorsPage] = await Promise.all([
    busca && !patientId
      ? apiFetch<Page<Patient>>("/patients", { query: { q: busca, limit: 10, offset: 0 } })
      : Promise.resolve(null),
    patientId ? apiFetch<Page<Doctor>>("/doctors", { query: { limit: 100, offset: 0 } }) : Promise.resolve(null),
  ]);

  const selectedPatient =
    patientId && isUuid(patientId) ? await apiFetch<Patient>(`/patients/${patientId}`).catch(() => null) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/atendimentos" className="text-sm text-teal-700 hover:underline">
          ← Atendimentos
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Novo atendimento</h1>
      </div>

      {erro ? <Alert tone="error">{erro}</Alert> : null}

      {!selectedPatient ? (
        <Card className="space-y-4">
          <h2 className="font-semibold text-slate-900">1. Escolha o paciente</h2>
          <form method="get" className="flex gap-2">
            <input
              name="q"
              defaultValue={busca}
              placeholder="Nome ou CPF"
              className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <Button type="submit">Buscar</Button>
          </form>
          {patientsPage && patientsPage.items.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhum paciente encontrado.</p>
          ) : null}
          {patientsPage && patientsPage.items.length > 0 ? (
            <ul className="divide-y divide-slate-100">
              {patientsPage.items.map((patient) => (
                <li key={patient.id} className="flex items-center justify-between py-2">
                  <span className="text-sm text-slate-800">{patient.full_name}</span>
                  <Link
                    href={`/atendimentos/novo?patient_id=${patient.id}`}
                    className="text-sm font-medium text-teal-700 hover:underline"
                  >
                    Selecionar
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </Card>
      ) : (
        <Card className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Paciente</p>
              <p className="font-semibold text-slate-900">{selectedPatient.full_name}</p>
            </div>
            <Link href="/atendimentos/novo" className="text-sm text-teal-700 hover:underline">
              Trocar
            </Link>
          </div>

          <form action={scheduleAppointmentAction} className="space-y-6">
            <AppointmentFields patientId={selectedPatient.id} doctors={doctorsPage?.items ?? []} />
            <div className="flex justify-end">
              <Button type="submit">Agendar</Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
