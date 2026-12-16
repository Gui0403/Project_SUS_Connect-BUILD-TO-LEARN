import Link from "next/link";
import { Card } from "@/components/ui/card";

export default function AcessoNegadoPage() {
  return (
    <div className="mx-auto max-w-md">
      <Card title="Acesso negado">
        <p className="text-sm text-slate-700">Seu perfil não tem permissão para acessar esta tela.</p>
        <p className="mt-4 text-sm">
          <Link href="/" className="font-medium text-teal-700 hover:underline">
            Voltar ao início
          </Link>
        </p>
      </Card>
    </div>
  );
}
