"use client";

// Cadastro de usuário pelo ADMIN. O campo de profissional aparece só para o perfil de médico.
// Erros de regra aparecem antes do envio; a action e a API validam de novo.
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { type UserFormErrors, validateUserForm } from "@/lib/user-form";
import { ROLE_LABELS } from "@/lib/roles";
import type { Doctor, Role } from "@/lib/types";

type Props = {
  action: (formData: FormData) => Promise<void>;
  doctors: Doctor[];
};

const SELECT_CLASS =
  "block w-full rounded-md border bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-600";
const ROLES: Role[] = ["RECEPTIONIST", "DOCTOR", "ADMIN"];

export function UserForm({ action, doctors }: Props) {
  const [errors, setErrors] = useState<UserFormErrors>({});
  const [role, setRole] = useState<string>("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const found = validateUserForm({
      email: String(data.get("email") ?? ""),
      full_name: String(data.get("full_name") ?? ""),
      password: String(data.get("password") ?? ""),
      role: String(data.get("role") ?? ""),
      doctor_id: String(data.get("doctor_id") ?? ""),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) event.preventDefault();
  }

  return (
    <form action={action} onSubmit={handleSubmit} noValidate className="grid gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <Field label="E-mail" name="email" type="email" maxLength={254} required error={errors.email ?? null} />
      </div>
      <div className="md:col-span-2">
        <Field label="Nome completo" name="full_name" maxLength={200} required error={errors.full_name ?? null} />
      </div>
      <div className="space-y-1">
        <label htmlFor="role" className="block text-sm font-medium text-slate-700">
          Perfil
        </label>
        <select
          id="role"
          name="role"
          value={role}
          onChange={(event) => setRole(event.target.value)}
          aria-invalid={errors.role ? true : undefined}
          className={`${SELECT_CLASS} ${errors.role ? "border-red-400" : "border-slate-300"}`}
        >
          <option value="">Selecione</option>
          {ROLES.map((item) => (
            <option key={item} value={item}>
              {ROLE_LABELS[item]}
            </option>
          ))}
        </select>
        {errors.role ? <p className="text-sm text-red-600">{errors.role}</p> : null}
      </div>
      {role === "DOCTOR" ? (
        <div className="space-y-1">
          <label htmlFor="doctor_id" className="block text-sm font-medium text-slate-700">
            Profissional vinculado
          </label>
          <select
            id="doctor_id"
            name="doctor_id"
            defaultValue=""
            aria-invalid={errors.doctor_id ? true : undefined}
            className={`${SELECT_CLASS} ${errors.doctor_id ? "border-red-400" : "border-slate-300"}`}
          >
            <option value="">Selecione</option>
            {doctors.map((doctor) => (
              <option key={doctor.id} value={doctor.id}>
                {doctor.full_name} — {doctor.specialty}
              </option>
            ))}
          </select>
          {errors.doctor_id ? <p className="text-sm text-red-600">{errors.doctor_id}</p> : null}
        </div>
      ) : null}
      <div className="md:col-span-2">
        <Field
          label="Senha inicial"
          name="password"
          type="password"
          maxLength={128}
          required
          autoComplete="new-password"
          hint="Mínimo de 10 caracteres. A pessoa troca a senha no primeiro acesso."
          error={errors.password ?? null}
        />
      </div>
      <div className="flex justify-end md:col-span-2">
        <Button type="submit">Criar usuário</Button>
      </div>
    </form>
  );
}
