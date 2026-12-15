import Link from "next/link";

export default function NotFound() {
    return (
        <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
            <h1 className="text-xl font-semibold">Página não encontrada</h1>
            <p className="text-sm text-slate-600">O endereço que você tentou abrir não existe.</p>
            <Link href="/" className="text-sm font-medium text-teal-700 hover:underline">
                Voltar ao início
            </Link>
        </main>
    );
}