export const EXAM_MAX_BYTES = 10 * 1024 * 1024;
export const EXAM_TYPES = ["application/pdf", "image/png", "image/jpeg"] as const;

/** Tamanho legível em KB/MB para a tela de exames. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Validação do arquivo no cliente/servidor antes de enviar: a API valida de novo. */
export function validateExamFile(file: { size: number; type: string } | null): string | null {
  if (!file || file.size === 0) return "Escolha um arquivo.";
  if (file.size > EXAM_MAX_BYTES) return "O arquivo passa do limite de 10 MB.";
  if (!(EXAM_TYPES as readonly string[]).includes(file.type)) return "Envie um PDF, PNG ou JPEG.";
  return null;
}

export const EXAM_NAME_MAX_LENGTH = 200;

export type ExamFormValues = {
  name: string;
  performed_at: string;
  file: { size: number; type: string } | null;
};

export type ExamFormErrors = Partial<Record<keyof ExamFormValues, string>>;

/** Regras do formulário de anexo, antes de qualquer envio. O arquivo só sobe depois que tudo estiver válido. */
export function validateExamForm(values: ExamFormValues): ExamFormErrors {
  const errors: ExamFormErrors = {};
  const name = values.name.trim();
  if (!name) errors.name = "Informe o nome do exame.";
  else if (name.length > EXAM_NAME_MAX_LENGTH) {
    errors.name = `O nome pode ter no máximo ${EXAM_NAME_MAX_LENGTH} caracteres.`;
  }
  if (!values.performed_at) errors.performed_at = "Informe a data de realização.";
  const fileError = validateExamFile(values.file);
  if (fileError) errors.file = fileError;
  return errors;
}
