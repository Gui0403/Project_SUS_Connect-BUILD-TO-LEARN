import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { registerVaccineAction } from "./actions";
import { PaginationNav } from "@/components/pagination-nav";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { ApiError, apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { formatDateOnly } from "@/lib/datetime";
import { PAGE_SIZE, firstParam, offsetFor, pageCount, parsePage, rangeLabel } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import type { Page, Patient, Vaccine } from "@/lib/types";
import { isUuid } from "@/lib/uuid";

type SearchParams = { [key: string]: string | string[] | undefined };

export default async function VacinasPage(props: { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> }) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  if (!isUuid(params.id)) notFound();
  const user = await getCurrentUser();
  if (!can(user.role, "vaccines.read")) redirect("/pacientes");

  let patient: Patient;
  try {
    patient = await apiFetch<Patient>(`/patients/${params.id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const page = parsePage(firstParam(searchParams.page));
  const data = await apiFetch<Page<Vaccine>>(`/patients/${patient.id}/vaccines`, {
    query: { limit: PAGE_SIZE, offset: offsetFor(page) },
  });
  const erro = firstParam(searchParams.erro);
  const canWrite = can(user.role, "vaccines.write") && patient.active;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link href={`/pacientes/${patient.id}`} className="text-sm text-teal-700 hover:underline">
          ← {patient.full_name}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Vacinas</h1>
      </div>

      {erro ? <Alert tone="error">{erro}</Alert> : null}

      {canWrite ? (
        <Card title="Registrar vacina">
          <form action={registerVaccineAction.bind(null, patient.id)} className="grid gap-4 md:grid-cols-2">
            <Field label="Vacina" name="vaccine_name" maxLength={120} required />
            <Field label="Dose" name="dose" maxLength={50} required hint="Ex.: 1ª dose, dose única, reforço" />
            <Field label="Lote (opcional)" name="lot_number" maxLength={50} />
            <Field label="Data de aplicação" name="applied_at" type="date" required />
            <div className="flex justify-end md:col-span-2">
              <Button type="submit">Registrar</Button>
            </div>
          </form>
        </Card>
      ) : null}

      <Card className="p-0">
        <div className="border-b border-slate-200 px-6 py-3 text-sm text-slate-500">
          {rangeLabel(data.total, data.offset, data.limit)}
        </div>
        {data.items.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">Nenhuma vacina registrada.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.items.map((vaccine) => (
              <li key={vaccine.id} className="px-6 py-3">
                <p className="text-sm font-medium text-slate-900">
                  {vaccine.vaccine_name} <span className="font-normal text-slate-500">· {vaccine.dose}</span>
                </p>
                <p className="text-xs text-slate-500">
                  Aplicada em {formatDateOnly(vaccine.applied_at)}
                  {vaccine.lot_number ? ` · lote ${vaccine.lot_number}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <PaginationNav base={`/pacientes/${patient.id}/vacinas`} params={{}} page={page} pages={pageCount(data.total)} />
    </div>
  );
}
