import Link from "next/link";
import { redirect } from "next/navigation";
import { PaginationNav } from "@/components/pagination-nav";
import { StatusBadge } from "@/components/appointments/status-badge";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { type AppointmentFiltro, appointmentsHref, upcomingSince } from "@/lib/dashboard-links";
import { formatClinicDateTime } from "@/lib/datetime";
import { namesById } from "@/lib/lookup";
import { PAGE_SIZE, firstParam, offsetFor, pageCount, parsePage, rangeLabel } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import type { Appointment, AppointmentStatus, Page } from "@/lib/types";

type SearchParams = { [key: string]: string | string[] | undefined };

const FILTERS: Array<{ value: AppointmentFiltro; label: string }> = [
  { value: "todos", label: "Todos" },
  { value: "agendados", label: "Agendados" },
  { value: "proximos", label: "Próximos" },
  { value: "concluidos", label: "Concluídos" },
  { value: "cancelados", label: "Cancelados" },
];

const STATUS_OF: Partial<Record<AppointmentFiltro, AppointmentStatus>> = {
  agendados: "SCHEDULED",
  proximos: "SCHEDULED",
  concluidos: "COMPLETED",
  cancelados: "CANCELLED",
};

function parseFiltro(status: string | undefined, proximos: string | undefined): AppointmentFiltro {
  if (proximos === "1") return "proximos";
  if (status === "SCHEDULED") return "agendados";
  if (status === "COMPLETED") return "concluidos";
  if (status === "CANCELLED") return "cancelados";
  return "todos";
}

export default async function AtendimentosPage(props: { searchParams: Promise<SearchParams> }) {
  const searchParams = await props.searchParams;
  const user = await getCurrentUser();
  if (!can(user.role, "appointments.read")) redirect("/");

  const filtro = parseFiltro(firstParam(searchParams.status), firstParam(searchParams.proximos));
  const page = parsePage(firstParam(searchParams.page));
  const data = await apiFetch<Page<Appointment>>("/appointments", {
    query: {
      status: STATUS_OF[filtro],
      scheduled_from: upcomingSince(filtro === "proximos", new Date()),
      limit: PAGE_SIZE,
      offset: offsetFor(page),
    },
  });

  const [patientNames, doctorNames] = await Promise.all([
    namesById("patients", data.items.map((a) => a.patient_id)),
    namesById("doctors", data.items.map((a) => a.doctor_id)),
  ]);
  const pages = pageCount(data.total);
  const deuErro = firstParam(searchParams.erro);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Atendimentos</h1>
          <p className="text-sm text-slate-500">{rangeLabel(data.total, data.offset, data.limit)}</p>
        </div>
        <Link
          href="/atendimentos/novo"
          className="inline-flex items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Novo atendimento
        </Link>
      </div>

      {deuErro ? <Alert tone="error">{deuErro}</Alert> : null}

      <nav aria-label="Filtrar por situação" className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => {
          const active = filter.value === filtro;
          return (
            <Link
              key={filter.value}
              href={appointmentsHref(filter.value)}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-3 py-1 text-sm font-medium ${
                active ? "bg-teal-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-300 hover:bg-slate-50"
              }`}
            >
              {filter.label}
            </Link>
          );
        })}
      </nav>

      <Card className="overflow-x-auto p-0">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Data e hora</th>
              <th className="px-4 py-3 font-medium">Paciente</th>
              <th className="px-4 py-3 font-medium">Profissional</th>
              <th className="px-4 py-3 font-medium">Situação</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Nenhum atendimento encontrado.
                </td>
              </tr>
            ) : (
              data.items.map((appointment) => (
                <tr key={appointment.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-900">{formatClinicDateTime(appointment.scheduled_at)}</td>
                  <td className="px-4 py-3 text-slate-700">{patientNames[appointment.patient_id]}</td>
                  <td className="px-4 py-3 text-slate-600">{doctorNames[appointment.doctor_id]}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={appointment.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/atendimentos/${appointment.id}`} className="font-medium text-teal-700 hover:underline">
                      Ver
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>

      <PaginationNav
        base="/atendimentos"
        params={{ status: STATUS_OF[filtro], proximos: filtro === "proximos" ? "1" : undefined }}
        page={page}
        pages={pages}
      />
    </div>
  );
}
