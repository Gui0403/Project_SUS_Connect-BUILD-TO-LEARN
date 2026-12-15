// Histórico clínico do paciente: atendimentos recentes e exames (exames só para o médico).
import Link from "next/link";
import { StatusBadge } from "@/components/appointments/status-badge";
import { Card } from "@/components/ui/card";
import { formatClinicDateTime, formatDateOnly } from "@/lib/datetime";
import type { Appointment, Exam } from "@/lib/types";

type Props = {
  patientId: string;
  appointments: Appointment[];
  doctorNames: Record<string, string>;
  exams: Exam[] | null; // null = o usuário não pode ver exames
};

export function PatientHistory({ patientId, appointments, doctorNames, exams }: Props) {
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
        <div className="mt-4">
        </div>
      </Card>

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
