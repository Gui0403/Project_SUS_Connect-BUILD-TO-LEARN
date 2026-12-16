import { notFound, redirect } from "next/navigation";
import { PatientFormView } from "@/components/patients/patient-form-view";
import { ApiError, apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { patientToForm } from "@/lib/patient-form";
import { can } from "@/lib/permissions";
import type { Patient } from "@/lib/types";
import { isUuid } from "@/lib/uuid";
import { updatePatientAction } from "../../actions";

export default async function EditarPacientePage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const user = await getCurrentUser();
  if (!can(user.role, "patients.write")) redirect("/pacientes");
  if (!isUuid(params.id)) notFound();

  let patient: Patient;
  try {
    patient = await apiFetch<Patient>(`/patients/${params.id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Editar paciente</h1>
        <p className="text-sm text-slate-500">{patient.full_name}</p>
      </div>
      <PatientFormView
        initial={patientToForm(patient)}
        submitLabel="Salvar alterações"
        cancelHref={`/pacientes/${patient.id}`}
        action={updatePatientAction.bind(null, patient.id)}
        cpfReadOnly
      />
    </div>
  );
}
