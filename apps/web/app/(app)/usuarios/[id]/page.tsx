import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { deactivateUserAction, resetUserPasswordAction } from "../actions";
import { ActiveBadge } from "@/components/ui/active-badge";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Field } from "@/components/ui/field";
import { ApiError, apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { USER_PASSWORD_MAX, USER_PASSWORD_MIN } from "@/lib/user-form";
import { firstParam } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import { ROLE_LABELS } from "@/lib/roles";
import type { UserAccount } from "@/lib/types";
import { isUuid } from "@/lib/uuid";

type SearchParams = { [key: string]: string | string[] | undefined };

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-slate-900">{value}</dd>
    </div>
  );
}

export default async function UsuarioDetalhePage(props: { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> }) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const viewer = await getCurrentUser();
  if (!can(viewer.role, "users.manage")) redirect("/");
  if (!isUuid(params.id)) notFound();

  let account: UserAccount;
  try {
    account = await apiFetch<UserAccount>(`/users/${params.id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const isSelf = account.id === viewer.id;
  const erro = firstParam(searchParams.erro);
  const desativado = firstParam(searchParams.desativado) === "1";
  const senhaRedefinida = firstParam(searchParams.senha_redefinida) === "1";
  const reset = resetUserPasswordAction.bind(null, account.id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/usuarios" className="text-sm text-teal-700 hover:underline">
            ← Usuários
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">{account.full_name}</h1>
          <div className="mt-2">
            <ActiveBadge active={account.active} />
          </div>
        </div>
        {account.active && !isSelf ? (
          <form action={deactivateUserAction.bind(null, account.id)}>
            <ConfirmButton
              label="Desativar usuário"
              title="Desativar este usuário?"
              description="Ele perde o acesso agora, e as sessões abertas são encerradas. Os dados continuam guardados."
              confirmLabel="Desativar"
            />
          </form>
        ) : null}
      </div>

      {erro ? <Alert tone="error">{erro}</Alert> : null}
      {desativado ? <Alert tone="success">Usuário desativado. O acesso foi encerrado.</Alert> : null}
      {senhaRedefinida ? (
        <Alert tone="success">Senha redefinida. A pessoa precisa trocá-la no próximo acesso.</Alert>
      ) : null}

      <Card title="Dados da conta">
        <dl className="grid gap-5 md:grid-cols-2">
          <Item label="E-mail" value={account.email} />
          <Item label="Perfil" value={ROLE_LABELS[account.role]} />
          <Item label="Troca de senha no próximo acesso" value={account.must_change_password ? "Sim" : "Não"} />
        </dl>
      </Card>

      {account.active ? (
        <Card title="Redefinir senha">
          <form action={reset} className="space-y-4">
            <input type="hidden" name="email" value={account.email} />
            <Field
              label="Senha temporária"
              name="password"
              type="password"
              minLength={USER_PASSWORD_MIN}
              maxLength={USER_PASSWORD_MAX}
              required
              autoComplete="new-password"
              hint={`Entre ${USER_PASSWORD_MIN} e ${USER_PASSWORD_MAX} caracteres. A pessoa troca no próximo acesso.`}
            />
            <div className="flex justify-end">
              <ConfirmButton
                label="Redefinir senha"
                title="Redefinir a senha deste usuário?"
                description="As sessões abertas dele são encerradas e ele precisa trocar a senha no próximo acesso."
                confirmLabel="Redefinir"
                variant="primary"
              />
            </div>
          </form>
        </Card>
      ) : null}
    </div>
  );
}
