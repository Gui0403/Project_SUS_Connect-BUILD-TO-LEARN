"use client";

import { useState } from "react";
import { logoutAction } from "@/app/session/actions";
import { Button } from "./ui/button";

export function LogoutButton() {
    const [pending, setPending] = useState(false);

    async function onClick() {
        setPending(true);
        await logoutAction(); // a ação limpa os cookies e redireciona para /login
    }

    return (
        <Button variant="secondary" onClick={onClick} disabled={pending}>
            {pending ? "Saindo..." : "Sair"}
        </Button>
    );
}