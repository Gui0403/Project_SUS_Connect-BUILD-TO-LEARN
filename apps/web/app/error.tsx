"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
    return (
        <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
            <h1 className="text-xl font-semibold">Algo deu errado</h1>
            <p className="text-sm text-slate-600">Não foi possível carregar esta página. Tente novamente.</p>
            <Button onClick={reset}>Tentar de novo</Button>
        </main>
    );
}