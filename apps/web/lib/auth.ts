import { cache } from "react";
import { apiFetch } from "./api";
import type { User } from "./types";

/** Usuário logado. O `cache` do React garante UMA chamada à API por requisição, mesmo usada em vários componentes. */
export const getCurrentUser = cache(() => apiFetch<User>("/auth/me"));