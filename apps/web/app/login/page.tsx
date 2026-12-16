import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { safeNextPath } from "@/lib/safe-redirect";
import { LoginForm } from "./login-form";

type Props = { searchParams: Promise<{ next?: string; reason?: string; changed?: string }> };

export default async function LoginPage(props: Props) {
  const searchParams = await props.searchParams;
    return (
        <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
            <div className="text-center">
                <h1 className="text-2xl font-bold text-teal-800">SUS Connect</h1>
                <p className="text-sm text-slate-500">Prontuário único (projeto educacional)</p>
            </div>
            {searchParams.reason === "expired" ? <Alert tone="info">Sua sessão terminou. Entre novamente.</Alert> : null}
            {searchParams.changed === "1" ? (
                <Alert tone="success">Senha alterada. Entre com a nova senha.</Alert>
            ) : null}
            <Card>
                <LoginForm next={safeNextPath(searchParams.next)} />
            </Card>
        </main>
    );
}