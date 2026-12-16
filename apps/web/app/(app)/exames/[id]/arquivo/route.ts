// Download do exame: o servidor busca o arquivo na API com o token do cookie e repassa ao navegador.
import { NextResponse } from "next/server";
import { API_URL } from "@/lib/env";
import { ACCESS_COOKIE } from "@/lib/session";
import { cookies } from "next/headers";
import { isUuid } from "@/lib/uuid";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token || !isUuid(params.id)) return NextResponse.json({ detail: "Não autorizado." }, { status: 401 });

  const response = await fetch(`${API_URL}/exams/${params.id}/file`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) {
    return NextResponse.json({ detail: "Exame não encontrado ou sem permissão." }, { status: response.status });
  }

  // Repassa o tipo e o nome do arquivo, vindos da API (Content-Disposition já sai como attachment).
  return new NextResponse(response.body, {
    headers: {
      "Content-Type": response.headers.get("Content-Type") ?? "application/octet-stream",
      "Content-Disposition": response.headers.get("Content-Disposition") ?? "attachment",
      "Cache-Control": "no-store",
    },
  });
}
