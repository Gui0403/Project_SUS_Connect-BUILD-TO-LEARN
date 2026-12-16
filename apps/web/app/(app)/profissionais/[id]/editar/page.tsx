import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { updateDoctorAction } from "../../actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { ApiError, apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { UF_CODES } from "@/lib/doctor-form";
import { firstParam } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import type { Doctor } from "@/lib/types";
import { isUuid } from "@/lib/uuid";

type SearchParams = { [key: string]: string | string[] | undefined };

const SELECT_CLASS =
  "block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-600";

export default async function EditarProfissionalPage(props: { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> }) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const user = await getCurrentUser();
  if (!can(user.role, "doctors.manage")) redirect("/");
  if (!isUuid(params.id)) notFound();

  let doctor: Doctor;
  try {
    doctor = await apiFetch<Doctor>(`/doctors/${params.id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  const erro = firstParam(searchParams.erro);
  const save = updateDoctorAction.bind(null, doctor.id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href={`/profissionais/${doctor.id}`} className="text-sm text-teal-700 hover:underline">
          ← {doctor.full_name}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Editar profissional</h1>
      </div>

      {erro ? <Alert tone="error">{erro}</Alert> : null}

      <Card>
        <form action={save} className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <Field label="Nome completo" name="full_name" maxLength={200} required defaultValue={doctor.full_name} />
          </div>
          <Field
            label="Número do registro"
            name="license_number"
            maxLength={20}
            required
            defaultValue={doctor.license_number}
            hint="Só o número, sem a UF. Ex.: 123456"
          />
          <div className="space-y-1">
            <label htmlFor="license_state" className="block text-sm font-medium text-slate-700">
              UF do registro
            </label>
            <select id="license_state" name="license_state" defaultValue={doctor.license_state} required className={SELECT_CLASS}>
              {UF_CODES.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <Field label="Especialidade" name="specialty" maxLength={100} required defaultValue={doctor.specialty} />
          </div>
          <div className="flex justify-end gap-3 md:col-span-2">
            <Link href={`/profissionais/${doctor.id}`} className="inline-flex items-center text-sm text-slate-600 hover:underline">
              Cancelar
            </Link>
            <Button type="submit">Salvar alterações</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
