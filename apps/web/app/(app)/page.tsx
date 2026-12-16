import Link from "next/link";
import { Card } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { type AppointmentFiltro, type PatientSituacao, appointmentsHref, patientsHref } from "@/lib/dashboard-links";
import { API_ORIGIN } from "@/lib/env";
import { can } from "@/lib/permissions";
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

const cardClass = "rounded-lg border border-slate-200 bg-white p-5 shadow-sm";

/** Cartão do painel. Com `href` ele é um link para a lista já filtrada; sem, é só informação. */
function Stat({ label, value, hint, href }: { label: string; value: number; hint?: string; href?: string }) {
  const content = (
    <>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </>
  );
  if (!href) return <div className={cardClass}>{content}</div>;
  return (
    <Link href={href} className={`${cardClass} block transition hover:border-teal-600 hover:shadow-card`}>
      {content}
    </Link>
  );
}

export default async function HomePage() {
  const user = await getCurrentUser();
  const [apiOk, summary] = await Promise.all([apiStatus(), apiFetch<DashboardSummary>("/dashboard/summary")]);

  // Só vira link quando o papel pode abrir a lista. ADMIN não tem essas telas.
  const canPatients = can(user.role, "patients.read");
  const canAppointments = can(user.role, "appointments.read");
  const pacientes = (situacao: PatientSituacao) => (canPatients ? patientsHref(situacao) : undefined);
  const atendimentos = (filtro: AppointmentFiltro) => (canAppointments ? appointmentsHref(filtro) : undefined);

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
          <Stat label="Pacientes ativos" value={summary.patients.active} href={pacientes("ativos")} />
          <Stat label="Pacientes inativos" value={summary.patients.inactive} href={pacientes("inativos")} />
          <Stat label="Atendimentos agendados" value={summary.appointments.scheduled} href={atendimentos("agendados")} />
          <Stat
            label="Próximos atendimentos"
            value={summary.appointments.upcoming}
            hint="Agendados a partir de agora"
            href={atendimentos("proximos")}
          />
          <Stat label="Atendimentos realizados" value={summary.appointments.completed} href={atendimentos("concluidos")} />
          <Stat label="Atendimentos cancelados" value={summary.appointments.cancelled} href={atendimentos("cancelados")} />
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
