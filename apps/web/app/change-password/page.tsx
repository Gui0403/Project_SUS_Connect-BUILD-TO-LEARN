import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth";
import { PasswordForm } from "./password-form";

export default async function ChangePasswordPage() {
    const user = await getCurrentUser();

    return (
        <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
            <div className="text-center">
                <h1 className="text-xl font-bold text-slate-900">Trocar senha</h1>
                <p className="text-sm text-slate-500">{user.email}</p>
            </div>
            {user.must_change_password ? (
                <Alert tone="info">Por segurança, defina uma nova senha antes de continuar.</Alert>
            ) : null}
            <Card>
                <PasswordForm />
            </Card>
            {user.must_change_password ? null : (
                <Link href="/" className="text-center text-sm text-teal-700 hover:underline">
                    Voltar ao início
                </Link>
            )}
            <p className="text-center text-xs text-slate-500">
                Ao trocar a senha, todas as suas sessões são encerradas e você entra de novo.
            </p>
        </main>
    );
}