import Link from "next/link";
import { redirect } from "next/navigation";
import { PaginationNav } from "@/components/pagination-nav";
import { ActiveBadge } from "@/components/ui/active-badge";
import { Card } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { PAGE_SIZE, firstParam, offsetFor, pageCount, parsePage, rangeLabel } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import type { Doctor, Page } from "@/lib/types";

type SearchParams = { [key: string]: string | string[] | undefined };

export default async function ProfissionaisPage(props: { searchParams: Promise<SearchParams> }) {
  const searchParams = await props.searchParams;
  const user = await getCurrentUser();
  if (!can(user.role, "doctors.manage")) redirect("/");

  const page = parsePage(firstParam(searchParams.page));
  const data = await apiFetch<Page<Doctor>>("/doctors", { query: { limit: PAGE_SIZE, offset: offsetFor(page) } });
  const pages = pageCount(data.total);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Profissionais</h1>
          <p className="text-sm text-slate-500">{rangeLabel(data.total, data.offset, data.limit)}</p>
        </div>
        <Link
          href="/profissionais/novo"
          className="inline-flex items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Novo profissional
        </Link>
      </div>

      <Card className="overflow-x-auto p-0">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Nome</th>
              <th className="px-4 py-3 font-medium">Registro</th>
              <th className="px-4 py-3 font-medium">Especialidade</th>
              <th className="px-4 py-3 font-medium">Situação</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Nenhum profissional cadastrado ainda.
                </td>
              </tr>
            ) : (
              data.items.map((doctor) => (
                <tr key={doctor.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{doctor.full_name}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {doctor.license_number} / {doctor.license_state}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{doctor.specialty}</td>
                  <td className="px-4 py-3">
                    <ActiveBadge active={doctor.active} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/profissionais/${doctor.id}`} className="font-medium text-teal-700 hover:underline">
                      Ver
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>

      <PaginationNav base="/profissionais" params={{}} page={page} pages={pages} />
    </div>
  );
}
