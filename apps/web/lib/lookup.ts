// A API devolve atendimentos e prontuários só com ids. Este helper busca os nomes para a tela.
// Cada nome é uma consulta por id; por isso as chamadas são feitas uma vez por id distinto.
import { ApiError, apiFetch } from "./api";

type Named = { full_name: string };

/** Mapa id -> nome. Id que não existe (404) aparece como "—" em vez de derrubar a página. */
export async function namesById(kind: "patients" | "doctors", ids: string[]): Promise<Record<string, string>> {
  const unique = [...new Set(ids)];
  const entries = await Promise.all(
    unique.map(async (id): Promise<[string, string]> => {
      try {
        const item = await apiFetch<Named>(`/${kind}/${id}`);
        return [id, item.full_name];
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return [id, "—"];
        throw error;
      }
    }),
  );
  return Object.fromEntries(entries);
}
