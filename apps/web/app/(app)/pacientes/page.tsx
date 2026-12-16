import Link from "next/link";
import { redirect } from "next/navigation";
import { PaginationNav } from "@/components/pagination-nav";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { type PatientSituacao, apiActiveParam, parsePatientSituacao } from "@/lib/dashboard-links";
import { ageFromBirthDate, formatCpf } from "@/lib/format";
import { PAGE_SIZE, firstParam, listHref, offsetFor, pageCount, parsePage, rangeLabel } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import type { Page, Patient } from "@/lib/types";

type SearchParams = { [key: string]: string | string[] | undefined };

const SITUACOES: Array<{ value: PatientSituacao; label: string }> = [
  { value: "todos", label: "Todos" },
  { value: "ativos", label: "Ativos" },
  { value: "inativos", label: "Inativos" },
];

export default async function PacientesPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser();
  if (!can(user.role, "patients.read")) redirect("/");

  const q = (firstParam(searchParams.q) ?? "").trim();
  const situacao = parsePatientSituacao(firstParam(searchParams.situacao));
  const page = parsePage(firstParam(searchParams.page));
  const data = await apiFetch<Page<Patient>>("/patients", {
    query: { q, active: apiActiveParam(situacao), limit: PAGE_SIZE, offset: offsetFor(page) },
  });
  const pages = pageCount(data.total);
  const canWrite = can(user.role, "patients.write");
  const deactivated = firstParam(searchParams.desativado) === "1";
  const filtroSituacao = situacao === "todos" ? undefined : situacao;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pacientes</h1>
          <p className="text-sm text-slate-500">{rangeLabel(data.total, data.offset, data.limit)}</p>
        </div>
        {canWrite ? (
          <Link
            href="/pacientes/novo"
            className="inline-flex items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            Novo paciente
          </Link>
        ) : null}
      </div>

      {deactivated ? <Alert tone="success">Paciente desativado.</Alert> : null}

      <form method="get" action="/pacientes" role="search" className="flex gap-2">
        {filtroSituacao ? <input type="hidden" name="situacao" value={filtroSituacao} /> : null}
        <input
          name="q"
          defaultValue={q}
          placeholder="Buscar por nome ou CPF"
          aria-label="Buscar paciente"
          className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
        />
        <Button type="submit" variant="secondary">
          Buscar
        </Button>
      </form>

      <nav aria-label="Filtrar por situação" className="flex flex-wrap gap-2">
        {SITUACOES.map((item) => {
          const active = item.value === situacao;
          return (
            <Link
              key={item.value}
              href={listHref("/pacientes", { q, situacao: item.value === "todos" ? undefined : item.value }, 1)}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-3 py-1 text-sm font-medium ${
                active ? "bg-teal-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-300 hover:bg-slate-50"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <Card className="overflow-x-auto p-0">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Nome</th>
              <th className="px-4 py-3 font-medium">CPF</th>
              <th className="px-4 py-3 font-medium">Idade</th>
              <th className="px-4 py-3 font-medium">Situação</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  {q
                    ? "Nenhum paciente encontrado para esta busca."
                    : situacao !== "todos"
                      ? "Nenhum paciente encontrado para este filtro."
                      : "Nenhum paciente cadastrado ainda."}
                </td>
              </tr>
            ) : (
              data.items.map((patient) => {
                const age = ageFromBirthDate(patient.birth_date);
                return (
                  <tr key={patient.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{patient.full_name}</td>
                    <td className="px-4 py-3 text-slate-600">{formatCpf(patient.cpf)}</td>
                    <td className="px-4 py-3 text-slate-600">{age === null ? "—" : `${age} anos`}</td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          patient.active
                            ? "rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700"
                            : "rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
                        }
                      >
                        {patient.active ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/pacientes/${patient.id}`} className="font-medium text-teal-700 hover:underline">
                        Ver
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </Card>

      <PaginationNav base="/pacientes" params={{ q, situacao: filtroSituacao }} page={page} pages={pages} />
    </div>
  );
}
