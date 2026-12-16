// Histórico clínico do paciente: atendimentos, vacinas e exames. Vacinas e exames só aparecem para o médico.
import Link from "next/link";
import { StatusBadge } from "@/components/appointments/status-badge";
import { Card } from "@/components/ui/card";
import { formatClinicDateTime, formatDateOnly } from "@/lib/datetime";
import type { Appointment, Exam, Vaccine } from "@/lib/types";

type Props = {
  patientId: string;
  appointments: Appointment[];
  doctorNames: Record<string, string>;
  vaccines: Vaccine[] | null; // null = o usuário não pode ver vacinas
  exams: Exam[] | null; // null = o usuário não pode ver exames
};

export function PatientHistory({ patientId, appointments, doctorNames, vaccines, exams }: Props) {
  return (
    <div className="space-y-6">
      <Card title="Atendimentos">
        {appointments.length === 0 ? (
          <p className="text-sm text-slate-500">Nenhum atendimento registrado.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {appointments.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <Link href={`/atendimentos/${a.id}`} className="text-sm font-medium text-teal-700 hover:underline">
                    {formatClinicDateTime(a.scheduled_at)}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {doctorNames[a.doctor_id]} · {a.reason}
                  </p>
                </div>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        )}
        {vaccines !== null ? (
          <div className="mt-4">
            <Link href={`/pacientes/${patientId}/prescricoes`} className="text-sm text-teal-700 hover:underline">
              Ver prescrições
            </Link>
          </div>
        ) : null}
      </Card>

      {vaccines !== null ? (
        <Card title="Vacinas">
          {vaccines.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhuma vacina registrada.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {vaccines.map((v) => (
                <li key={v.id} className="py-2 text-sm text-slate-800">
                  {v.vaccine_name} <span className="text-slate-500">· {v.dose} · {formatDateOnly(v.applied_at)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4">
            <Link href={`/pacientes/${patientId}/vacinas`} className="text-sm text-teal-700 hover:underline">
              Gerenciar vacinas
            </Link>
          </div>
        </Card>
      ) : null}

      {exams !== null ? (
        <Card title="Exames">
          {exams.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhum exame anexado.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {exams.slice(0, 5).map((exam) => (
                <li key={exam.id} className="flex items-center justify-between py-2 text-sm">
                  <span className="text-slate-800">
                    {exam.name} <span className="text-slate-500">({formatDateOnly(exam.performed_at)})</span>
                  </span>
                  <a href={`/exames/${exam.id}/arquivo`} className="font-medium text-teal-700 hover:underline">
                    Baixar
                  </a>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4">
            <Link href={`/pacientes/${patientId}/exames`} className="text-sm text-teal-700 hover:underline">
              Gerenciar exames
            </Link>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
