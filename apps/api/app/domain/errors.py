"""Erros de negócio. Não sabem nada de HTTP: a camada api decide o status de cada um."""


class DomainError(Exception):
    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class NotFoundError(DomainError):
    """O recurso pedido não existe."""


class ConflictError(DomainError):
    """Duplicidade ou regra de estado violada (ex.: editar paciente desativado)."""


class InvalidDataError(DomainError):
    """Dado que viola uma regra do domínio (ex.: CPF inválido)."""


class ForbiddenError(DomainError):
    """A ação não é permitida a quem a pediu."""


class UnsupportedMediaError(DomainError):
    """Tipo de arquivo não aceito."""


class PayloadTooLargeError(DomainError):
    """Arquivo maior que o limite."""


class AuthenticationError(DomainError):
    """Credenciais ou token inválidos. Nunca diz qual parte falhou."""


class InvalidCurrentPasswordError(DomainError):
    """A senha atual informada não confere."""
