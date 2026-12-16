// Busca ao vivo da lista de pacientes: o navegador chama esta rota, e o servidor repassa à API com o token do cookie httpOnly.
// Sem cookie a resposta é 401 em JSON (e não um redirecionamento para HTML), para o cliente tratar o erro.
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { ApiError, apiFetch } from "@/lib/api";
import { patientListApiQuery } from "@/lib/patient-list";
import { ACCESS_COOKIE } from "@/lib/session";
import { parsePatientSituacao } from "@/lib/dashboard-links";
import { parsePage } from "@/lib/pagination";
import type { Page, Patient } from "@/lib/types";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(request: NextRequest) {
  if (!(await cookies()).get(ACCESS_COOKIE)?.value) {
    return NextResponse.json({ detail: "Sessão expirada." }, { status: 401, headers: NO_STORE });
  }

  const { searchParams } = request.nextUrl;
  const query = patientListApiQuery({
    q: searchParams.get("q") ?? "",
    situacao: parsePatientSituacao(searchParams.get("situacao") ?? undefined),
    page: parsePage(searchParams.get("page") ?? undefined),
  });

  try {
    const data = await apiFetch<Page<Patient>>("/patients", { query });
    return NextResponse.json(data, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ detail: error.message }, { status: error.status, headers: NO_STORE });
    }
    throw error;
  }
}
