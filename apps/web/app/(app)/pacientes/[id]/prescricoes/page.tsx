import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PaginationNav } from "@/components/pagination-nav";
import { Card } from "@/components/ui/card";
import { ApiError, apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { formatClinicDateTime } from "@/lib/datetime";
import { PAGE_SIZE, firstParam, offsetFor, pageCount, parsePage, rangeLabel } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import type { Page, Patient, Prescription } from "@/lib/types";
import { isUuid } from "@/lib/uuid";

type SearchParams = { [key: string]: string | string[] | undefined };

export default async function PrescricoesPacientePage(props: { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> }) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  if (!isUuid(params.id)) notFound();
  const user = await getCurrentUser();
  if (!can(user.role, "prescriptions.read")) redirect("/pacientes");

  let patient: Patient;
  try {
    patient = await apiFetch<Patient>(`/patients/${params.id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const page = parsePage(firstParam(searchParams.page));
  const data = await apiFetch<Page<Prescription>>(`/patients/${patient.id}/prescriptions`, {
    query: { limit: PAGE_SIZE, offset: offsetFor(page) },
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link href={`/pacientes/${patient.id}`} className="text-sm text-teal-700 hover:underline">
          ← {patient.full_name}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Prescrições</h1>
        <p className="text-sm text-slate-500">{rangeLabel(data.total, data.offset, data.limit)}</p>
      </div>

      {data.items.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-500">Nenhuma prescrição registrada.</p>
        </Card>
      ) : (
        data.items.map((prescription) => (
          <Card key={prescription.id} title={`Emitida em ${formatClinicDateTime(prescription.created_at)}`}>
            <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-800">
              {prescription.items.map((item) => (
                <li key={item.id}>
                  <span className="font-medium">{item.medication}</span> — {item.dosage}, {item.frequency}, por{" "}
                  {item.duration}
                  {item.instructions ? <span className="block text-xs text-slate-500">{item.instructions}</span> : null}
                </li>
              ))}
            </ol>
            <div className="mt-3 text-xs">
              <Link href={`/atendimentos/${prescription.appointment_id}`} className="text-teal-700 hover:underline">
                Ver atendimento
              </Link>
            </div>
          </Card>
        ))
      )}

      <PaginationNav base={`/pacientes/${patient.id}/prescricoes`} params={{}} page={page} pages={pageCount(data.total)} />
    </div>
  );
}
