"use client";

import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { changePasswordAction } from "./actions";

export function PasswordForm() {
    const [error, setError] = useState<string | null>(null);
    const [pending, setPending] = useState(false);

    async function onSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setError(null);
        setPending(true);
        const result = await changePasswordAction(data);
        setPending(false);
        if (result?.error) setError(result.error);
    }

    return (
        <form onSubmit={onSubmit} className="space-y-4">
            {error ? <Alert tone="error">{error}</Alert> : null}
            <Field label="Senha atual" name="current_password" type="password" autoComplete="current-password" required />
            <Field
                label="Nova senha"
                name="new_password"
                type="password"
                autoComplete="new-password"
                minLength={10}
                required
                hint="Pelo menos 10 caracteres, e diferente do seu e-mail."
            />
            <Field label="Confirme a nova senha" name="confirm_password" type="password" autoComplete="new-password" required />
            <Button type="submit" disabled={pending} className="w-full">
                {pending ? "Salvando..." : "Trocar senha"}
            </Button>
        </form>
    );
}