"use client";

import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { loginAction } from "./actions";

export function LoginForm({ next }: { next: string }) {
    const [error, setError] = useState<string | null>(null);
    const [pending, setPending] = useState(false);

    async function onSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setError(null);
        setPending(true);
        const result = await loginAction(data); // em caso de sucesso, a ação redireciona e não volta aqui
        setPending(false);
        if (result?.error) setError(result.error);
    }

    return (
        <form onSubmit={onSubmit} className="space-y-4">
            <input type="hidden" name="next" value={next} />
            {error ? <Alert tone="error">{error}</Alert> : null}
            <Field label="E-mail" name="email" type="email" autoComplete="username" required autoFocus />
            <Field label="Senha" name="password" type="password" autoComplete="current-password" required />
            <Button type="submit" disabled={pending} className="w-full">
                {pending ? "Entrando..." : "Entrar"}
            </Button>
        </form>
    );
}