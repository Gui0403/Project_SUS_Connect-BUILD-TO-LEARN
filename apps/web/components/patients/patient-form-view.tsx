"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { PatientActionResult } from "@/app/(app)/pacientes/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { SEX_LABELS } from "@/lib/format";
import type { PatientFieldName, PatientForm } from "@/lib/patient-form";

type Props = {
  initial: PatientForm;
  submitLabel: string;
  cancelHref: string;
  action: (data: FormData) => Promise<PatientActionResult>;
  cpfReadOnly?: boolean;
};

const SELECT_CLASS =
  "block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-600";

export function PatientFormView({ initial, submitLabel, cancelHref, action, cpfReadOnly = false }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<PatientFieldName, string>>>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError(null);
    setFieldErrors({});
    setPending(true);
    const result = await action(data);
    setPending(false);
    if (result) {
      if (result.field) {
        setFieldErrors({ [result.field]: result.error });
      } else {
        setError(result.error);
      }
    }
  }

  const err = (name: PatientFieldName) => fieldErrors[name];

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {error ? <Alert tone="error">{error}</Alert> : null}

      <Card title="Dados pessoais">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <Field label="Nome completo" name="full_name" defaultValue={initial.full_name} required error={err("full_name")} />
          </div>
          <Field
            label="CPF"
            name="cpf"
            defaultValue={initial.cpf}
            required
            readOnly={cpfReadOnly}
            hint={cpfReadOnly ? "O CPF não pode ser alterado." : "Só números ou com pontos e traço."}
            error={err("cpf")}
          />
          <Field label="CNS (cartão SUS)" name="cns" defaultValue={initial.cns} hint="15 dígitos, opcional." error={err("cns")} />
          <Field
            label="Data de nascimento"
            name="birth_date"
            type="date"
            defaultValue={initial.birth_date}
            required
            error={err("birth_date")}
          />
          <div className="space-y-1">
            <label htmlFor="sex" className="block text-sm font-medium text-slate-700">
              Sexo
            </label>
            <select id="sex" name="sex" defaultValue={initial.sex} required className={SELECT_CLASS}>
              <option value="">Selecione</option>
              {(Object.keys(SEX_LABELS) as Array<keyof typeof SEX_LABELS>).map((value) => (
                <option key={value} value={value}>
                  {SEX_LABELS[value]}
                </option>
              ))}
            </select>
            {err("sex") ? <p className="text-sm text-red-600">{err("sex")}</p> : null}
          </div>
          <Field label="Telefone" name="phone" type="tel" defaultValue={initial.phone} error={err("phone")} />
          <div className="md:col-span-2">
            <Field label="E-mail" name="email" type="email" defaultValue={initial.email} error={err("email")} />
          </div>
        </div>
      </Card>

      <Card title="Endereço (opcional)">
        <p className="mb-4 text-sm text-slate-500">Se preencher um campo, preencha todos.</p>
        <div className="grid gap-4 md:grid-cols-6">
          <div className="md:col-span-4">
            <Field label="Rua" name="street" defaultValue={initial.street} error={err("street")} />
          </div>
          <div className="md:col-span-2">
            <Field label="Número" name="number" defaultValue={initial.number} error={err("number")} />
          </div>
          <div className="md:col-span-2">
            <Field label="Bairro" name="district" defaultValue={initial.district} error={err("district")} />
          </div>
          <div className="md:col-span-2">
            <Field label="Cidade" name="city" defaultValue={initial.city} error={err("city")} />
          </div>
          <div className="md:col-span-1">
            <Field label="UF" name="state" maxLength={2} defaultValue={initial.state} error={err("state")} />
          </div>
          <div className="md:col-span-1">
            <Field label="CEP" name="zip_code" defaultValue={initial.zip_code} error={err("zip_code")} />
          </div>
        </div>
      </Card>

      <div className="flex items-center justify-end gap-3">
        <Link
          href={cancelHref}
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancelar
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
