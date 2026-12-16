import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { ActiveBadge } from "@/components/ui/active-badge";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ApiError, apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { ageFromBirthDate, formatCns, formatCpf, formatDate, formatPhone, formatZip, SEX_LABELS } from "@/lib/format";
import { firstParam } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import type { Patient } from "@/lib/types";
import { isUuid } from "@/lib/uuid";
import { deactivatePatientAction, reactivatePatientAction } from "../actions";
import { PatientTimeline } from "@/components/patients/patient-timeline";
import { buildTimeline } from "@/lib/patient-timeline";
import { namesById } from "@/lib/lookup";
import type { Appointment, Exam, Page, Prescription, Role, Vaccine } from "@/lib/types";

/** Registros do paciente para a linha do tempo. Cada tipo só é buscado se o papel pode vê-lo. */
async function loadTimeline(patientId: string, role: Role) {
  const [appointments, exams, vaccines, prescriptions] = await Promise.all([
    apiFetch<Page<Appointment>>("/appointments", { query: { patient_id: patientId, limit: 50, offset: 0 } }),
    can(role, "exams.read")
      ? apiFetch<Page<Exam>>(`/patients/${patientId}/exams`, { query: { limit: 50, offset: 0 } })
      : Promise.resolve(null),
    can(role, "vaccines.read")
      ? apiFetch<Page<Vaccine>>(`/patients/${patientId}/vaccines`, { query: { limit: 50, offset: 0 } })
      : Promise.resolve(null),
    can(role, "prescriptions.read")
      ? apiFetch<Page<Prescription>>(`/patients/${patientId}/prescriptions`, { query: { limit: 50, offset: 0 } })
      : Promise.resolve(null),
  ]);
  const doctorNames = await namesById("doctors", appointments.items.map((a) => a.doctor_id));
  const events = buildTimeline({
    appointments: appointments.items,
    exams: exams ? exams.items : null,
    vaccines: vaccines ? vaccines.items : null,
    prescriptions: prescriptions ? prescriptions.items : null,
    doctorNames,
  });

  const actions = [
    ...(can(role, "exams.read") ? [{ label: "Gerenciar exames", href: `/pacientes/${patientId}/exames` }] : []),
    ...(can(role, "vaccines.read") ? [{ label: "Gerenciar vacinas", href: `/pacientes/${patientId}/vacinas` }] : []),
    ...(can(role, "prescriptions.read") ? [{ label: "Ver prescrições", href: `/pacientes/${patientId}/prescricoes` }] : []),
  ];
  return { events, actions };
}

type SearchParams = { [key: string]: string | string[] | undefined };

function Item({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-slate-900">{value && value !== "" ? value : "—"}</dd>
    </div>
  );
}

export default async function PacienteDetalhePage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: SearchParams;
}) {
  const user = await getCurrentUser();
  if (!can(user.role, "patients.read")) redirect("/");
  if (!isUuid(params.id)) notFound();

  let patient: Patient;
  try {
    patient = await apiFetch<Patient>(`/patients/${params.id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const timeline = await loadTimeline(patient.id, user.role);

  const age = ageFromBirthDate(patient.birth_date);
  const address = patient.address
    ? `${patient.address.street}, ${patient.address.number} — ${patient.address.district}, ${patient.address.city}/${patient.address.state} · CEP ${formatZip(patient.address.zip_code)}`
    : null;
  const error = firstParam(searchParams.erro);
  const reativado = firstParam(searchParams.reativado) === "1";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">
            <Link href="/pacientes" className="hover:underline">
              Pacientes
            </Link>{" "}
            / {patient.full_name}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{patient.full_name}</h1>
          <div className="mt-2">
            <ActiveBadge active={patient.active} />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {can(user.role, "patients.write") && patient.active ? (
            <Link
              href={`/pacientes/${patient.id}/editar`}
              className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Editar
            </Link>
          ) : null}
          {can(user.role, "patients.reactivate") && !patient.active ? (
            <form action={reactivatePatientAction.bind(null, patient.id)}>
              <ConfirmButton
                label="Reativar paciente"
                title="Reativar este paciente?"
                description="Ele volta a poder receber atendimentos. O histórico já estava guardado."
                confirmLabel="Reativar"
                variant="primary"
              />
            </form>
          ) : null}
          {can(user.role, "patients.deactivate") && patient.active ? (
            <form action={deactivatePatientAction.bind(null, patient.id)}>
              <ConfirmButton
                label="Desativar paciente"
                title="Desativar este paciente?"
                description="O cadastro e o histórico continuam guardados. O paciente deixa de receber atendimentos novos."
                confirmLabel="Desativar"
              />
            </form>
          ) : null}
        </div>
      </div>

      {error ? <Alert tone="error">{error}</Alert> : null}
      {reativado ? <Alert tone="success">Paciente reativado. Ele volta a receber atendimentos.</Alert> : null}

      <Card title="Dados pessoais">
        <dl className="grid gap-5 md:grid-cols-3">
          <Item label="CPF" value={formatCpf(patient.cpf)} />
          <Item label="CNS" value={patient.cns ? formatCns(patient.cns) : null} />
          <Item label="Sexo" value={SEX_LABELS[patient.sex]} />
          <Item
            label="Nascimento"
            value={age === null ? formatDate(patient.birth_date) : `${formatDate(patient.birth_date)} (${age} anos)`}
          />
          <Item label="Telefone" value={patient.phone ? formatPhone(patient.phone) : null} />
          <Item label="E-mail" value={patient.email} />
          <div className="md:col-span-3">
            <Item label="Endereço" value={address} />
          </div>
        </dl>
      </Card>

      <PatientTimeline events={timeline.events} actions={timeline.actions} />
    </div>
  );
}
