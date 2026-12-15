import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { attachExamAction } from "./actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { ApiError, apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { formatDateOnly } from "@/lib/datetime";
import { formatBytes } from "@/lib/exams";
import { firstParam, PAGE_SIZE, offsetFor, parsePage, rangeLabel } from "@/lib/pagination";
import { can } from "@/lib/permissions";
import type { Page, Patient, Exam } from "@/lib/types";
import { isUuid } from "@/lib/uuid";

type SearchParams = { [key: string]: string | string[] | undefined };

export default async function ExamesPacientePage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: SearchParams;
}) {
  if (!isUuid(params.id)) notFound();
  const user = await getCurrentUser();
  if (!can(user.role, "exams.attach") && !can(user.role, "exams.read")) redirect("/");

  let patient: Patient;
  try {
    patient = await apiFetch<Patient>(`/patients/${params.id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const canRead = can(user.role, "exams.read");
  const canAttach = can(user.role, "exams.attach") && patient.active;
  const page = parsePage(firstParam(searchParams.page));
  const erro = firstParam(searchParams.erro);

  // Só o médico lista exames; a recepção vê apenas o formulário de anexo.
  const exams = canRead
    ? await apiFetch<Page<Exam>>(`/patients/${patient.id}/exams`, {
        query: { limit: PAGE_SIZE, offset: offsetFor(page) },
      })
    : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link href={`/pacientes/${patient.id}`} className="text-sm text-teal-700 hover:underline">
          ← {patient.full_name}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Exames</h1>
      </div>

      {erro ? <Alert tone="error">{erro}</Alert> : null}

      {canAttach ? (
        <Card title="Anexar exame">
          <form action={attachExamAction.bind(null, patient.id)} className="grid gap-4 md:grid-cols-2">
            <Field label="Nome do exame" name="name" maxLength={200} required />
            <Field label="Data de realização" name="performed_at" type="date" required />
            <div className="space-y-1 md:col-span-2">
              <label htmlFor="file" className="block text-sm font-medium text-slate-700">
                Arquivo
              </label>
              <input
                id="file"
                name="file"
                type="file"
                accept="application/pdf,image/png,image/jpeg"
                required
                className="block w-full text-sm text-slate-700"
              />
              <p className="text-xs text-slate-500">PDF, PNG ou JPEG, até 10 MB.</p>
            </div>
            <div className="flex justify-end md:col-span-2">
              <Button type="submit">Anexar</Button>
            </div>
          </form>
        </Card>
      ) : null}

      {exams ? (
        <Card className="p-0">
          <div className="border-b border-slate-200 px-6 py-3 text-sm text-slate-500">
            {rangeLabel(exams.total, exams.offset, exams.limit)}
          </div>
          {exams.items.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-slate-500">Nenhum exame anexado.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {exams.items.map((exam) => (
                <li key={exam.id} className="flex flex-wrap items-center justify-between gap-2 px-6 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{exam.name}</p>
                    <p className="text-xs text-slate-500">
                      {formatDateOnly(exam.performed_at)} · {exam.file_name} · {formatBytes(exam.size_bytes)}
                    </p>
                  </div>
                  <a href={`/exames/${exam.id}/arquivo`} className="text-sm font-medium text-teal-700 hover:underline">
                    Baixar
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}
    </div>
  );
}
