"use client";

import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { type PatientSituacao } from "@/lib/dashboard-links";
import { ageFromBirthDate, formatCpf } from "@/lib/format";
import { pageCount, rangeLabel } from "@/lib/pagination";
import { patientListKey, type PatientListParams } from "@/lib/patient-list";
import type { Page, Patient } from "@/lib/types";

const SITUACOES: Array<{ value: PatientSituacao; label: string }> = [
  { value: "todos", label: "Todos" },
  { value: "ativos", label: "Ativos" },
  { value: "inativos", label: "Inativos" },
];

const DEBOUNCE_MS = 300;

async function fetchPatients(params: PatientListParams): Promise<Page<Patient>> {
  const search = new URLSearchParams({
    q: params.q.trim(),
    situacao: params.situacao,
    page: String(params.page),
  });
  // redirect "manual": se a sessão expirou, o proxy redireciona para o login. Isso vira "opaqueredirect" aqui,
  // e a pessoa é mandada para entrar de novo, em vez de ver um erro de leitura do HTML.
  const response = await fetch(`/api/patients?${search.toString()}`, { cache: "no-store", redirect: "manual" });
  if (response.type === "opaqueredirect" || response.status === 401) {
    // Navegação completa de propósito: descarta da memória o cache do React Query da sessão que terminou.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login?reason=expired");
    throw new Error("Sua sessão terminou. Entre novamente.");
  }
  if (!response.ok) throw new Error("Não foi possível carregar os pacientes. Tente de novo.");
  return (await response.json()) as Page<Patient>;
}

function sameParams(a: PatientListParams, b: PatientListParams): boolean {
  return a.q.trim() === b.q.trim() && a.situacao === b.situacao && a.page === b.page;
}

/**
 * Lista de pacientes com busca ao vivo. A primeira página vem do servidor (initial);
 * depois disso, cada mudança de busca, situação ou página passa pelo React Query (cache e estados).
 */
export function PatientList({ initial }: { initial: { params: PatientListParams; data: Page<Patient> } }) {
  const [search, setSearch] = useState(initial.params.q);
  const [params, setParams] = useState<PatientListParams>(initial.params);

  // Digitou e parou: espera um pouco e só então muda a consulta (e volta para a página 1).
  useEffect(() => {
    const timer = setTimeout(() => {
      const nextQ = search.trim();
      if (nextQ === params.q.trim()) return;
      setParams((current) => ({ ...current, q: nextQ, page: 1 }));
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search, params.q]);

  const query = useQuery({
    queryKey: patientListKey(params),
    queryFn: () => fetchPatients(params),
    initialData: sameParams(params, initial.params) ? initial.data : undefined,
    placeholderData: keepPreviousData,
  });

  const data = query.data;
  const pages = data ? pageCount(data.total) : 1;
  const hasSearch = params.q.trim() !== "";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-slate-500" aria-live="polite">
          {data ? rangeLabel(data.total, data.offset, data.limit) : "Carregando..."}
        </p>
      </div>

      <div className="flex gap-2">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por nome ou CPF"
          aria-label="Buscar paciente"
          className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
        />
      </div>

      <nav aria-label="Filtrar por situação" className="flex flex-wrap gap-2">
        {SITUACOES.map((item) => {
          const active = item.value === params.situacao;
          return (
            <button
              key={item.value}
              type="button"
              aria-pressed={active}
              onClick={() => setParams((current) => ({ ...current, situacao: item.value, page: 1 }))}
              className={`rounded-full px-3 py-1 text-sm font-medium ${
                active ? "bg-teal-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-300 hover:bg-slate-50"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {query.isError ? <Alert tone="error">{query.error.message}</Alert> : null}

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
            {!data ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Carregando...
                </td>
              </tr>
            ) : data.items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  {hasSearch
                    ? "Nenhum paciente encontrado para esta busca."
                    : params.situacao !== "todos"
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

      {data && pages > 1 ? (
        <div className="flex items-center justify-between gap-3 text-sm">
          <button
            type="button"
            disabled={params.page <= 1 || query.isFetching}
            onClick={() => setParams((current) => ({ ...current, page: current.page - 1 }))}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            Anterior
          </button>
          <span className="text-slate-500">
            Página {params.page} de {pages}
          </span>
          <button
            type="button"
            disabled={params.page >= pages || query.isFetching}
            onClick={() => setParams((current) => ({ ...current, page: current.page + 1 }))}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            Próxima
          </button>
        </div>
      ) : null}
    </>
  );
}
