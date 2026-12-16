import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { deactivateDoctorAction } from "../actions";
import { Alert } from "@/components/ui/alert";
import { ActiveBadge } from "@/components/ui/active-badge";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Card } from "@/components/ui/card";
import { ApiError, apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { firstParam } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import type { Doctor } from "@/lib/types";
import { isUuid } from "@/lib/uuid";

type SearchParams = { [key: string]: string | string[] | undefined };

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-slate-900">{value}</dd>
    </div>
  );
}

export default async function ProfissionalDetalhePage(props: { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> }) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const user = await getCurrentUser();
  if (!can(user.role, "doctors.manage")) redirect("/");
  if (!isUuid(params.id)) notFound();

  let doctor: Doctor;
  try {
    doctor = await apiFetch<Doctor>(`/doctors/${params.id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const erro = firstParam(searchParams.erro);
  const criado = firstParam(searchParams.criado) === "1";
  const desativado = firstParam(searchParams.desativado) === "1";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/profissionais" className="text-sm text-teal-700 hover:underline">
            ← Profissionais
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">{doctor.full_name}</h1>
          <div className="mt-2">
            <ActiveBadge active={doctor.active} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/profissionais/${doctor.id}/editar`}
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Editar
          </Link>
        {doctor.active ? (
          <form action={deactivateDoctorAction.bind(null, doctor.id)}>
            <ConfirmButton
              label="Desativar profissional"
              title="Desativar este profissional?"
              description="Ele deixa de aparecer para novos atendimentos. O histórico continua guardado."
              confirmLabel="Desativar"
            />
          </form>
        ) : null}
        </div>
      </div>

      {erro ? <Alert tone="error">{erro}</Alert> : null}
      {firstParam(searchParams.atualizado) === "1" ? <Alert tone="success">Dados do profissional atualizados.</Alert> : null}
      {criado ? <Alert tone="success">Profissional cadastrado.</Alert> : null}
      {desativado ? <Alert tone="success">Profissional desativado.</Alert> : null}

      <Card title="Dados do profissional">
        <dl className="grid gap-5 md:grid-cols-2">
          <Item label="Registro" value={`${doctor.license_number} / ${doctor.license_state}`} />
          <Item label="Especialidade" value={doctor.specialty} />
        </dl>
      </Card>
    </div>
  );
}
