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
