"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { logoutAction } from "@/app/session/actions";
import { Button } from "./ui/button";

export function LogoutButton() {
    const [pending, setPending] = useState(false);
    const queryClient = useQueryClient();

    async function onClick() {
        setPending(true);
        queryClient.clear(); // nada de dado de paciente do usuário que saiu fica no navegador
        await logoutAction(); // a ação limpa os cookies e redireciona para /login
    }

    return (
        <Button variant="secondary" onClick={onClick} disabled={pending}>
            {pending ? "Saindo..." : "Sair"}
        </Button>
    );
}
