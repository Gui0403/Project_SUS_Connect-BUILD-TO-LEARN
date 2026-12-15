import { Card } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { API_ORIGIN } from "@/lib/env";
import { ROLE_LABELS } from "@/lib/roles";
import type { DashboardSummary } from "@/lib/types";

async function apiStatus(): Promise<boolean> {
  try {
    const response = await fetch(`${API_ORIGIN}/health/db`, { cache: "no-store" });
    return response.ok;
  } catch {
    return false;
  }
}

function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

export default async function HomePage() {
  const user = await getCurrentUser();
  const [apiOk, summary] = await Promise.all([apiStatus(), apiFetch<DashboardSummary>("/dashboard/summary")]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Olá, {user.full_name}</h1>
        <p className="text-sm text-slate-500">Você entrou como {ROLE_LABELS[user.role]}.</p>
      </div>

      <section aria-labelledby="painel" className="space-y-3">
        <h2 id="painel" className="text-base font-semibold text-slate-900">
          Painel
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Stat label="Pacientes ativos" value={summary.patients.active} />
          <Stat label="Pacientes inativos" value={summary.patients.inactive} />
          <Stat label="Atendimentos agendados" value={summary.appointments.scheduled} />
          <Stat label="Próximos atendimentos" value={summary.appointments.upcoming} hint="Agendados a partir de agora" />
          <Stat label="Atendimentos realizados" value={summary.appointments.completed} />
          <Stat label="Atendimentos cancelados" value={summary.appointments.cancelled} />
        </div>
      </section>

      <Card title="Estado do sistema">
        <p className="text-sm">
          API e banco de dados:{" "}
          <span className={apiOk ? "font-medium text-emerald-700" : "font-medium text-red-700"}>
            {apiOk ? "funcionando" : "indisponível"}
          </span>
        </p>
      </Card>
    </div>
  );
}
