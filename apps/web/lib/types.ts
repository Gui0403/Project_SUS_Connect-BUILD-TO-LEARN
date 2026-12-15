// Tipos que espelham o que a API devolve. Mantidos à mão e pequenos: a API é a fonte da verdade.

export type Role = "ADMIN" | "DOCTOR" | "RECEPTIONIST";

export type User = {
    id: string;
    email: string;
    full_name: string;
    role: Role;
    doctor_id: string | null;
    active: boolean;
    must_change_password: boolean;
};

export type Sex = "F" | "M" | "OTHER";

export type Address = {
    street: string;
    number: string;
    district: string;
    city: string;
    state: string;
    zip_code: string;
};

export type Patient = {
    id: string;
    full_name: string;
    cpf: string;
    cns: string | null;
    birth_date: string; // AAAA-MM-DD
    sex: Sex;
    phone: string | null;
    email: string | null;
    address: Address | null;
    active: boolean;
};

/** Resposta paginada de qualquer listagem da API: {items, total, limit, offset}. */
export type Page<T> = {
    items: T[];
    total: number;
    limit: number;
    offset: number;
};

export type DashboardSummary = {
    patients: { active: number; inactive: number };
    appointments: { scheduled: number; completed: number; cancelled: number; upcoming: number };
};
