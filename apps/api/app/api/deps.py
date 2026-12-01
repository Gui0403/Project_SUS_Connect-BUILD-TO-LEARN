"""Dependências de autenticação e autorização (negar por padrão)."""

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.api.audit import RequestAudit, get_request_audit
from app.api.services import get_auth_service
from app.application.auth_service import AuthService
from app.domain.errors import AuthenticationError, ForbiddenError
from app.domain.user import Role, User

_bearer = HTTPBearer(auto_error=False)


def authenticated_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    auth: AuthService = Depends(get_auth_service),
) -> User:
    """Usuário do token. Não exige troca de senha pendente (usado em /auth/me e /auth/change-password)."""
    if credentials is None:
        raise AuthenticationError("Not authenticated")
    return auth.authenticate(credentials.credentials)


def active_user(user: User = Depends(authenticated_user)) -> User:
    if user.must_change_password:
        raise ForbiddenError("Password change required")
    return user


def require_roles(*roles: Role):
    allowed = set(roles)

    def checker(
        request: Request,
        user: User = Depends(active_user),
        audit: RequestAudit = Depends(get_request_audit),
    ) -> User:
        if user.role not in allowed:
            route = request.scope.get("route")
            path = getattr(
                route, "path", request.url.path
            )  # o modelo da rota, sem ids reais
            audit.denied(user, f"{request.method} {path}")  # grava ANTES de recusar
            raise ForbiddenError("Forbidden")
        return user

    return checker
