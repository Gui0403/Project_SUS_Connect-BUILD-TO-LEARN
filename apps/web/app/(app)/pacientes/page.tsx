import Link from "next/link";
import { redirect } from "next/navigation";
import { PatientList } from "@/components/patients/patient-list";
import { Alert } from "@/components/ui/alert";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { parsePatientSituacao } from "@/lib/dashboard-links";
import { firstParam, parsePage } from "@/lib/pagination";
import { patientListApiQuery } from "@/lib/patient-list";
import { can } from "@/lib/permissions";
import type { Page, Patient } from "@/lib/types";

type SearchParams = { [key: string]: string | string[] | undefined };

export default async function PacientesPage(props: { searchParams: Promise<SearchParams> }) {
  const searchParams = await props.searchParams;
  const user = await getCurrentUser();
  if (!can(user.role, "patients.read")) redirect("/");

  // A URL define a primeira carga (links do painel e marcadores). Depois, a lista muda sem recarregar a página.
  const params = {
    q: (firstParam(searchParams.q) ?? "").trim(),
    situacao: parsePatientSituacao(firstParam(searchParams.situacao)),
    page: parsePage(firstParam(searchParams.page)),
  };
  const data = await apiFetch<Page<Patient>>("/patients", { query: patientListApiQuery(params) });
  const canWrite = can(user.role, "patients.write");
  const deactivated = firstParam(searchParams.desativado) === "1";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Pacientes</h1>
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

      <PatientList initial={{ params, data }} />
    </div>
  );
}
