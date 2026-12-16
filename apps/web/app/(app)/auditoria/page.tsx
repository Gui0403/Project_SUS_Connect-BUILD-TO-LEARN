import Link from "next/link";
import { redirect } from "next/navigation";
import { PaginationNav } from "@/components/pagination-nav";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AUDIT_ACTIONS, AUDIT_ACTION_LABELS, type AuditParams, actorLabel, parseAuditFilters, userNamesById } from "@/lib/audit";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { formatClinicDateTime } from "@/lib/datetime";
import { PAGE_SIZE, firstParam, offsetFor, pageCount, parsePage, rangeLabel } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import { ROLE_LABELS } from "@/lib/roles";
import type { AuditLog, Page, UserAccount } from "@/lib/types";

// Nomes para a coluna Usuário: a lista de usuários vem em páginas de até 100; o teto de 1000 evita laço sem fim.
async function loadUserAccounts(): Promise<UserAccount[]> {
  const all: UserAccount[] = [];
  for (let offset = 0; offset < 1000; offset += 100) {
    const page = await apiFetch<Page<UserAccount>>("/users", { query: { limit: 100, offset } });
    all.push(...page.items);
    if (page.items.length === 0 || all.length >= page.total) break;
  }
  return all;
}

type SearchParams = { [key: string]: string | string[] | undefined };

const INPUT =
  "block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-600";

export default async function AuditoriaPage(props: { searchParams: Promise<SearchParams> }) {
  const searchParams = await props.searchParams;
  const user = await getCurrentUser();
  if (!can(user.role, "audit.read")) redirect("/");

  // Somente leitura: a API não tem rota para alterar ou apagar uma entrada de auditoria.
  const raw: AuditParams = {
    acao: firstParam(searchParams.acao),
    ator: firstParam(searchParams.ator),
    paciente: firstParam(searchParams.paciente),
    desde: firstParam(searchParams.desde),
    ate: firstParam(searchParams.ate),
  };
  const filters = parseAuditFilters(raw);
  const page = parsePage(firstParam(searchParams.page));
  const [data, accounts] = await Promise.all([
    apiFetch<Page<AuditLog>>("/audit-logs", { query: { ...filters, limit: PAGE_SIZE, offset: offsetFor(page) } }),
    loadUserAccounts(),
  ]);
  const names = userNamesById(accounts);
  const pages = pageCount(data.total);

  // Só repassa para a paginação o que foi aceito como filtro válido.
  const navParams = {
    acao: filters.action,
    ator: filters.actor_id,
    paciente: filters.patient_id,
    desde: filters.since ? raw.desde : undefined,
    ate: filters.until ? raw.ate : undefined,
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Auditoria</h1>
        <p className="text-sm text-slate-500">
          Registro de acessos e ações do sistema. Somente leitura. {rangeLabel(data.total, data.offset, data.limit)}
        </p>
      </div>

      <Card title="Filtros">
        <form method="get" action="/auditoria" className="grid gap-4 md:grid-cols-3">
          <div className="space-y-1">
            <label htmlFor="acao" className="block text-sm font-medium text-slate-700">
              Ação
            </label>
            <select id="acao" name="acao" defaultValue={filters.action ?? ""} className={INPUT}>
              <option value="">Todas</option>
              {AUDIT_ACTIONS.map((action) => (
                <option key={action} value={action}>
                  {AUDIT_ACTION_LABELS[action]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="ator" className="block text-sm font-medium text-slate-700">
              Identificador do usuário
            </label>
            <input id="ator" name="ator" defaultValue={filters.actor_id ?? ""} placeholder="Ex.: 3f2a…" className={INPUT} />
          </div>
          <div className="space-y-1">
            <label htmlFor="paciente" className="block text-sm font-medium text-slate-700">
              Identificador do paciente
            </label>
            <input id="paciente" name="paciente" defaultValue={filters.patient_id ?? ""} className={INPUT} />
          </div>
          <div className="space-y-1">
            <label htmlFor="desde" className="block text-sm font-medium text-slate-700">
              De
            </label>
            <input id="desde" name="desde" type="date" defaultValue={filters.since ? raw.desde : ""} className={INPUT} />
          </div>
          <div className="space-y-1">
            <label htmlFor="ate" className="block text-sm font-medium text-slate-700">
              Até
            </label>
            <input id="ate" name="ate" type="date" defaultValue={filters.until ? raw.ate : ""} className={INPUT} />
          </div>
          <div className="flex items-end justify-end gap-3">
            <Link href="/auditoria" className="text-sm text-teal-700 hover:underline">
              Limpar
            </Link>
            <Button type="submit">Filtrar</Button>
          </div>
        </form>
      </Card>

      <Card className="overflow-x-auto p-0">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Quando</th>
              <th className="px-4 py-3 font-medium">Ação</th>
              <th className="px-4 py-3 font-medium">Usuário</th>
              <th className="px-4 py-3 font-medium">Perfil</th>
              <th className="px-4 py-3 font-medium">Recurso</th>
              <th className="px-4 py-3 font-medium">Paciente</th>
              <th className="px-4 py-3 font-medium">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.items.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  Nenhum registro para estes filtros.
                </td>
              </tr>
            ) : (
              data.items.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 whitespace-nowrap text-slate-900">{formatClinicDateTime(log.occurred_at)}</td>
                  <td className="px-4 py-3 text-slate-700">{AUDIT_ACTION_LABELS[log.action]}</td>
                  <td className="px-4 py-3 text-slate-900">{actorLabel(log.actor_id, names)}</td>
                  <td className="px-4 py-3 text-slate-600">{log.actor_role ? ROLE_LABELS[log.actor_role] : "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{log.resource_type}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{log.patient_id ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-500">{log.ip_address ?? "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>

      <PaginationNav base="/auditoria" params={navParams} page={page} pages={pages} />
    </div>
  );
}
