import { redirect } from "next/navigation";
import { PatientFormView } from "@/components/patients/patient-form-view";
import { getCurrentUser } from "@/lib/auth";
import { emptyPatientForm } from "@/lib/patient-form";
import { can } from "@/lib/permissions";
import { createPatientAction } from "../actions";

export default async function NovoPacientePage() {
  const user = await getCurrentUser();
  if (!can(user.role, "patients.write")) redirect("/pacientes");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Novo paciente</h1>
        <p className="text-sm text-slate-500">Cadastro único: o CPF identifica o paciente.</p>
      </div>
      <PatientFormView
        initial={emptyPatientForm()}
        submitLabel="Cadastrar paciente"
        cancelHref="/pacientes"
        action={createPatientAction}
      />
    </div>
  );
}
