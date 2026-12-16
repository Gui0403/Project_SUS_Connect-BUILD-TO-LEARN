import Link from "next/link";
import { redirect } from "next/navigation";
import { createDoctorAction } from "../actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { getCurrentUser } from "@/lib/auth";
import { UF_CODES } from "@/lib/doctor-form";
import { firstParam } from "@/lib/pagination";
import { can } from "@/lib/permissions";

type SearchParams = { [key: string]: string | string[] | undefined };

const SELECT_CLASS =
  "block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-600";

export default async function NovoProfissionalPage(props: { searchParams: Promise<SearchParams> }) {
  const searchParams = await props.searchParams;
  const user = await getCurrentUser();
  if (!can(user.role, "doctors.manage")) redirect("/");
  const erro = firstParam(searchParams.erro);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/profissionais" className="text-sm text-teal-700 hover:underline">
          ← Profissionais
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Novo profissional</h1>
      </div>

      {erro ? <Alert tone="error">{erro}</Alert> : null}

      <Card>
        <form action={createDoctorAction} className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <Field label="Nome completo" name="full_name" maxLength={200} required />
          </div>
          <Field
            label="Número do registro"
            name="license_number"
            maxLength={20}
            required
            hint="Só o número, sem a UF. Ex.: 123456"
          />
          <div className="space-y-1">
            <label htmlFor="license_state" className="block text-sm font-medium text-slate-700">
              UF do registro
            </label>
            <select id="license_state" name="license_state" defaultValue="" required className={SELECT_CLASS}>
              <option value="">Selecione</option>
              {UF_CODES.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <Field label="Especialidade" name="specialty" maxLength={100} required />
          </div>
          <div className="flex justify-end gap-3 md:col-span-2">
            <Link href="/profissionais" className="inline-flex items-center text-sm text-slate-600 hover:underline">
              Cancelar
            </Link>
            <Button type="submit">Cadastrar</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
