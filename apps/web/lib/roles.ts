import type { Role } from "./types";

export const ALL_ROLES: Role[] = ["ADMIN", "DOCTOR", "RECEPTIONIST"];

export const ROLE_LABELS: Record<Role, string> = {
    ADMIN: "Administrador",
    DOCTOR: "Médico",
    RECEPTIONIST: "Recepcionista",
};

export function isRole(value: unknown): value is Role {
    return typeof value === "string" && (ALL_ROLES as string[]).includes(value);
}

export type NavItem = { href: string; label: string; roles: Role[] };

// Cada continuação do Frontend acrescenta aqui as telas que passsam a existir.
export const NAV_ITEMS: NavItem[] = [
    { href: "/", label: "Início", roles: ALL_ROLES },
    { href: "/pacientes", label: "Pacientes", roles: ["DOCTOR", "RECEPTIONIST"] },
    { href: "/atendimentos", label: "Atendimentos", roles: ["DOCTOR", "RECEPTIONIST"] },
    { href: "/profissionais", label: "Profissionais", roles: ["ADMIN"] },
    { href: "/usuarios", label: "Usuários", roles: ["ADMIN"] },
    { href: "/usuarios/novo", label: "Novo usuário", roles: ["ADMIN"] },
    { href: "/auditoria", label: "Auditoria", roles: ["ADMIN"] },
];

export function navFor(role: Role): NavItem[] {
    return NAV_ITEMS.filter((item) => item.roles.includes(role));
}