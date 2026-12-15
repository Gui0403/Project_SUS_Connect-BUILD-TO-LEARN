import Link from "next/link";
import { listHref } from "@/lib/pagination";

type Props = {
  base: string;
  params: Record<string, string | undefined>;
  page: number;
  pages: number;
};

const LINK = "rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50";
const DISABLED = "rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-400";

/** Anterior/Próxima. Some quando a listagem cabe em uma página. */
export function PaginationNav({ base, params, page, pages }: Props) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Paginação" className="flex items-center justify-between">
      {page > 1 ? (
        <Link href={listHref(base, params, page - 1)} className={LINK}>
          Anterior
        </Link>
      ) : (
        <span className={DISABLED} aria-disabled="true">
          Anterior
        </span>
      )}
      <span className="text-sm text-slate-500">
        Página {page} de {pages}
      </span>
      {page < pages ? (
        <Link href={listHref(base, params, page + 1)} className={LINK}>
          Próxima
        </Link>
      ) : (
        <span className={DISABLED} aria-disabled="true">
          Próxima
        </span>
      )}
    </nav>
  );
}
