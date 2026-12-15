// Paginação por ?page=N na URL. A API usa limit/offset; a conversão fica aqui.
export const PAGE_SIZE = 20;

/** Lê o primeiro valor de um parâmetro de URL (o Next pode devolver uma lista). */
export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Página atual a partir do parâmetro da URL. Valor inválido vira a página 1. */
export function parsePage(value: string | undefined): number {
  const page = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(page) && page >= 1 ? page : 1;
}

export function offsetFor(page: number, limit: number = PAGE_SIZE): number {
  return (page - 1) * limit;
}

export function pageCount(total: number, limit: number = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / limit));
}

/** Monta o link de uma página mantendo os outros filtros (ex.: a busca). A página 1 não aparece na URL. */
export function listHref(base: string, params: Record<string, string | undefined>, page: number): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value && value.trim() !== "") search.set(key, value.trim());
  }
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `${base}?${query}` : base;
}

/** "1–20 de 45", ou "Nenhum resultado". */
export function rangeLabel(total: number, offset: number, limit: number = PAGE_SIZE): string {
  if (total === 0) return "Nenhum resultado";
  const start = offset + 1;
  const end = Math.min(offset + limit, total);
  return `${start}–${end} de ${total}`;
}
