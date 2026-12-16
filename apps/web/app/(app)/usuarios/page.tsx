import Link from "next/link";
import { redirect } from "next/navigation";
import { PaginationNav } from "@/components/pagination-nav";
import { ActiveBadge } from "@/components/ui/active-badge";
import { Card } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { PAGE_SIZE, firstParam, offsetFor, pageCount, parsePage, rangeLabel } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import { ROLE_LABELS } from "@/lib/roles";
import type { Page, UserAccount } from "@/lib/types";

type SearchParams = { [key: string]: string | string[] | undefined };

export default async function UsuariosPage(props: { searchParams: Promise<SearchParams> }) {
  const searchParams = await props.searchParams;
  const user = await getCurrentUser();
  if (!can(user.role, "users.manage")) redirect("/");

  const page = parsePage(firstParam(searchParams.page));
  const data = await apiFetch<Page<UserAccount>>("/users", { query: { limit: PAGE_SIZE, offset: offsetFor(page) } });
  const pages = pageCount(data.total);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Usuários</h1>
          <p className="text-sm text-slate-500">{rangeLabel(data.total, data.offset, data.limit)}</p>
        </div>
        <Link
          href="/usuarios/novo"
          className="inline-flex items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Novo usuário
        </Link>
      </div>

      <Card className="overflow-x-auto p-0">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Nome</th>
              <th className="px-4 py-3 font-medium">E-mail</th>
              <th className="px-4 py-3 font-medium">Perfil</th>
              <th className="px-4 py-3 font-medium">Situação</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Nenhum usuário cadastrado.
                </td>
              </tr>
            ) : (
              data.items.map((account) => (
                <tr key={account.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{account.full_name}</td>
                  <td className="px-4 py-3 text-slate-600">{account.email}</td>
                  <td className="px-4 py-3 text-slate-600">{ROLE_LABELS[account.role]}</td>
                  <td className="px-4 py-3">
                    <ActiveBadge active={account.active} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/usuarios/${account.id}`} className="font-medium text-teal-700 hover:underline">
                      Ver
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>

      <PaginationNav base="/usuarios" params={{}} page={page} pages={pages} />
    </div>
  );
}
