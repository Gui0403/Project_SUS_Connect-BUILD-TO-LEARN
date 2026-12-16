// A API devolve mensagens de erro em inglês (contrato em docs/architecture.md); aqui elas viram português.
// Cada mensagem do domínio tem tradução, e um teste confere que nenhuma ficou sem.

const MESSAGES: Record<string, string> = {
    "A medical record is required to complete the appointment": "É preciso registrar o prontuário antes de concluir o atendimento.",
    "Addendum text is required": "Escreva o texto do adendo.",
    "Anamnesis, diagnosis and conduct are required": "Anamnese, diagnóstico e conduta são obrigatórios.",
    "Appointment belongs to another patient": "Este atendimento pertence a outro paciente.",
    "Appointment not found": "Atendimento não encontrado.",
    "Birth date cannot be in the future": "A data de nascimento não pode estar no futuro.",
    "CNS must have 15 digits": "O CNS deve ter 15 dígitos.",
    "CPF already registered": "Já existe um paciente cadastrado com este CPF.",
    "CPF cannot be changed": "O CPF não pode ser alterado.",
    "Doctor is deactivated": "Este profissional está desativado.",
    "Doctor not found": "Profissional não encontrado.",
    "Email already registered": "Este e-mail já está cadastrado.",
    "Exam file not found": "Arquivo do exame não encontrado.",
    "Exam name is required": "Informe o nome do exame.",
    "Exam not found": "Exame não encontrado.",
    "File content does not match the declared type": "O conteúdo do arquivo não corresponde ao tipo informado.",
    "File too large (max 10 MB)": "Arquivo muito grande (máximo de 10 MB).",
    Forbidden: "Você não tem permissão para esta ação.",
    "Full name is required": "Informe o nome completo.",
    "Full name, license number and specialty are required": "Nome, registro profissional e especialidade são obrigatórios.",
    "Invalid CPF": "CPF inválido.",
    "Invalid credentials": "E-mail ou senha incorretos.",
    "Invalid current password": "A senha atual não confere.",
    "License already registered": "Este registro profissional já está cadastrado.",
    "License state must have 2 letters": "A UF do registro deve ter 2 letras.",
    "Medical record already registered for this appointment": "Este atendimento já tem prontuário registrado.",
    "Medical record not found": "Prontuário não encontrado.",
    "Medical record requires a scheduled appointment": "O prontuário só pode ser registrado em um atendimento agendado.",
    "Not authenticated": "Sua sessão não é válida. Entre novamente.",
    "Not your appointment": "Este atendimento pertence a outro médico.",
    "Only scheduled appointments can be cancelled": "Só é possível cancelar atendimentos agendados.",
    "Only scheduled appointments can be completed": "Só é possível concluir atendimentos agendados.",
    "Only scheduled appointments can be updated": "Só é possível editar atendimentos agendados.",
    "Password change required": "É necessário trocar a senha antes de continuar.",
    "Password must differ from email": "A senha deve ser diferente do e-mail.",
    "Patient cannot be changed": "O paciente do atendimento não pode ser alterado.",
    "Patient is deactivated": "Este paciente está desativado.",
    "Patient is already active": "Este paciente já está ativo.",
    "Patient not found": "Paciente não encontrado.",
    "Reason is required": "Informe o motivo.",
    "Refresh token not found": "Sessão não encontrada. Entre novamente.",
    "Resource type is required": "O tipo de recurso é obrigatório.",
    "Unsupported file type (allowed: PDF, PNG, JPEG)": "Tipo de arquivo não aceito (permitidos: PDF, PNG e JPEG).",
    "User already exists or doctor already linked": "Este usuário já existe ou o profissional já está vinculado a outro usuário.",
    "User not found": "Usuário não encontrado.",
    "doctor_id is only allowed for DOCTOR users": "O vínculo com profissional só vale para usuários médicos.",
    "doctor_id is required for DOCTOR users": "Usuários médicos precisam estar vinculados a um profissional.",
    // respostas padrão do FastAPI
    "Not Found": "Recurso não encontrado.",
    "Method Not Allowed": "Operação não permitida.",
    "Vaccine name and dose are required": "Informe o nome da vacina e a dose.",
    "Vaccine cannot be applied in the future": "A data de aplicação não pode estar no futuro.",
    "Medication, dosage, frequency and duration are required": "Medicamento, dose, frequência e duração são obrigatórios.",
    "A prescription needs 1 to 20 items": "A prescrição precisa ter de 1 a 20 medicamentos.",
    "Prescription requires a scheduled appointment": "A prescrição só pode ser feita em atendimento agendado.",
};

// Mensagens com número dentro (a API as monta com f-string).
const PATTERNS: Array<[RegExp, (match: RegExpMatchArray) => string]> = [
    [/^Password must have at least (\d+) characters$/, (m) => `A senha deve ter pelo menos ${m[1]} caracteres.`],
    [/^Password must have at most (\d+) characters$/, (m) => `A senha deve ter no máximo ${m[1]} caracteres.`],
];

export const KNOWN_MESSAGES: string[] = Object.keys(MESSAGES);

/** Traduz uma mensagem da API. Se não conhecer, devolve o próprio texto (nunca esconde um erro). */
export function translateApiMessage(message: string): string {
    const exact = MESSAGES[message];
    if (exact) return exact;
    for (const [pattern, build] of PATTERNS) {
        const match = message.match(pattern);
        if (match) return build(match);
    }
    return message;
}

const DEFAULT_ERROR = "Não foi possível concluir a operação.";

/** Extrai uma mensagem legível do campo `detail` de uma resposta de erro da API. */
export function messageFromDetail(detail: unknown, fallback: string = DEFAULT_ERROR): string {
    if (typeof detail === "string") return translateApiMessage(detail);
    // Erros de validação do próprio FastAPI/Pydantic chegam como lista: ainda sem tradução campo a campo.
    if (Array.isArray(detail) && detail.length > 0) return "Verifique os campos informados.";
    return fallback;
}