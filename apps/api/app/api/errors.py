"""Traduz erros de domínio em respostas HTTP. É aqui (e só aqui) que erro de negócio vira status."""

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.domain.errors import (
    AuthenticationError,
    ConflictError,
    DomainError,
    ForbiddenError,
    InvalidCurrentPasswordError,
    InvalidDataError,
    NotFoundError,
    PayloadTooLargeError,
    UnsupportedMediaError,
)

_STATUS = {
    AuthenticationError: 401,
    InvalidCurrentPasswordError: 400,
    NotFoundError: 404,
    ConflictError: 409,
    InvalidDataError: 422,
    ForbiddenError: 403,
    UnsupportedMediaError: 415,
    PayloadTooLargeError: 413,
}


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(DomainError)
    async def handle_domain_error(_request: Request, exc: DomainError) -> JSONResponse:
        status = next(
            (code for cls, code in _STATUS.items() if isinstance(exc, cls)), 400
        )
        headers = {"WWW-Authenticate": "Bearer"} if status == 401 else None
        return JSONResponse(
            status_code=status, content={"detail": exc.message}, headers=headers
        )
