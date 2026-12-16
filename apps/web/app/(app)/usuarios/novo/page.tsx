import Link from "next/link";
import { redirect } from "next/navigation";
import { createUserAction } from "../actions";
import { UserForm } from "@/components/users/user-form";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { firstParam } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import type { Doctor, Page } from "@/lib/types";

type SearchParams = { [key: string]: string | string[] | undefined };

export default async function NovoUsuarioPage(props: { searchParams: Promise<SearchParams> }) {
  const searchParams = await props.searchParams;
  const user = await getCurrentUser();
  if (!can(user.role, "users.manage")) redirect("/");

  const doctors = await apiFetch<Page<Doctor>>("/doctors", { query: { limit: 100, offset: 0 } });
  const erro = firstParam(searchParams.erro);
  const criado = firstParam(searchParams.criado) === "1";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/" className="text-sm text-teal-700 hover:underline">
          ← Início
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Novo usuário</h1>
        <p className="text-sm text-slate-500">Crie o acesso de uma pessoa da equipe.</p>
      </div>

      {erro ? <Alert tone="error">{erro}</Alert> : null}
      {criado ? <Alert tone="success">Usuário criado. Ele precisa trocar a senha no primeiro acesso.</Alert> : null}

      <Card>
        <UserForm action={createUserAction} doctors={doctors.items.filter((doctor) => doctor.active)} />
      </Card>
    </div>
  );
}
