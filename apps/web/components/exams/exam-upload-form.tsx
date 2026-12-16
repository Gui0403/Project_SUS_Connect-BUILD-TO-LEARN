"use client";

// Formulário de anexo de exame. Confere nome, data e arquivo no navegador: se houver erro, o envio para aqui
// e nenhum arquivo sobe. A action no servidor repete as mesmas regras.
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { EXAM_NAME_MAX_LENGTH, type ExamFormErrors, validateExamForm } from "@/lib/exams";

type Props = {
  action: (formData: FormData) => Promise<void>;
};

export function ExamUploadForm({ action }: Props) {
  const [errors, setErrors] = useState<ExamFormErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const file = data.get("file");
    const found = validateExamForm({
      name: String(data.get("name") ?? ""),
      performed_at: String(data.get("performed_at") ?? ""),
      file: file instanceof File ? { size: file.size, type: file.type } : null,
    });
    setErrors(found);
    if (Object.keys(found).length > 0) event.preventDefault();
  }

  return (
    <form action={action} onSubmit={handleSubmit} noValidate className="grid gap-4 md:grid-cols-2">
      <Field
        label="Nome do exame"
        name="name"
        maxLength={EXAM_NAME_MAX_LENGTH}
        required
        error={errors.name ?? null}
      />
      <Field
        label="Data de realização"
        name="performed_at"
        type="date"
        required
        error={errors.performed_at ?? null}
      />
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
          aria-invalid={errors.file ? true : undefined}
          className="block w-full text-sm text-slate-700"
        />
        {errors.file ? (
          <p className="text-sm text-red-600">{errors.file}</p>
        ) : (
          <p className="text-xs text-slate-500">PDF, PNG ou JPEG, até 10 MB.</p>
        )}
      </div>
      <div className="flex justify-end md:col-span-2">
        <Button type="submit">Anexar</Button>
      </div>
    </form>
  );
}
