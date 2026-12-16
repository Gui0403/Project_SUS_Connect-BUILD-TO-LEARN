// Linha do tempo única do paciente. Cada registro aparece uma vez, do mais recente para o mais antigo.
import Link from "next/link";
import { StatusBadge } from "@/components/appointments/status-badge";
import { Card } from "@/components/ui/card";
import type { TimelineEvent, TimelineKind } from "@/lib/patient-timeline";

type Action = { label: string; href: string };

type Props = {
  events: TimelineEvent[];
  actions: Action[];
};

const KIND_LABELS: Record<TimelineKind, string> = {
  atendimento: "Atendimento",
  exame: "Exame",
  vacina: "Vacina",
  prescricao: "Prescrição",
};

/** "2030-01-15T10:00" -> "15/01/2030 10:00"; registros só com data mostram só a data. */
function formatKey(kind: TimelineKind, at: string): string {
  const [year, month, day] = at.slice(0, 10).split("-");
  const date = `${day}/${month}/${year}`;
  return kind === "exame" || kind === "vacina" ? date : `${date} ${at.slice(11, 16)}`;
}

export function PatientTimeline({ events, actions }: Props) {
  return (
    <Card title="Linha do tempo">
      {actions.length > 0 ? (
        <div className="mb-4 flex flex-wrap gap-4">
          {actions.map((action) => (
            <Link key={action.href} href={action.href} className="text-sm text-teal-700 hover:underline">
              {action.label}
            </Link>
          ))}
        </div>
      ) : null}

      {events.length === 0 ? (
        <p className="text-sm text-slate-500">Nenhum registro ainda.</p>
      ) : (
        <ol className="space-y-4 border-l border-slate-200 pl-6">
          {events.map((event) => (
            <li key={event.id} className="relative">
              <span aria-hidden className="absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full bg-teal-600" />
              <p className="text-xs uppercase tracking-wide text-slate-500">
                {KIND_LABELS[event.kind]} · {formatKey(event.kind, event.at)}
              </p>
              {event.kind === "exame" ? (
                // Download é uma rota de arquivo, não uma página: link comum, sem navegação do Next.
                <a href={event.href} className="font-medium text-slate-900 hover:text-teal-700 hover:underline">
                  {event.title}
                </a>
              ) : (
                <Link href={event.href} className="font-medium text-slate-900 hover:text-teal-700 hover:underline">
                  {event.title}
                </Link>
              )}
              <p className="text-sm text-slate-500">{event.detail}</p>
              {event.status ? (
                <div className="mt-1">
                  <StatusBadge status={event.status} />
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      )}
      <p className="mt-4 text-xs text-slate-400">Mostra até 50 registros de cada tipo, do mais recente.</p>
    </Card>
  );
}
