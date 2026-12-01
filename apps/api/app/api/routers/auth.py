from dataclasses import asdict

from fastapi import APIRouter, Depends, Request, Response

from app.api.audit import client_ip
from app.api.deps import authenticated_user
from app.api.schemas import (
    ChangePasswordRequest,
    LoginRequest,
    LogoutRequest,
    RefreshRequest,
    TokenResponse,
    UserOut,
)
from app.api.services import get_auth_service
from app.application.auth_service import AuthService, TokenPair
from app.domain.user import User

router = APIRouter(prefix="/auth", tags=["auth"])


def _tokens(pair: TokenPair) -> TokenResponse:
    return TokenResponse.model_validate(asdict(pair))


@router.post("/login", response_model=TokenResponse)
def login(
    request: Request,
    body: LoginRequest,
    service: AuthService = Depends(get_auth_service),
):
    return _tokens(
        service.login(body.email, body.password, ip_address=client_ip(request))
    )


@router.post("/refresh", response_model=TokenResponse)
def refresh(body: RefreshRequest, service: AuthService = Depends(get_auth_service)):
    return _tokens(service.refresh(body.refresh_token))


@router.post("/logout", status_code=204, response_class=Response)
def logout(
    request: Request,
    body: LogoutRequest,
    user: User = Depends(authenticated_user),
    service: AuthService = Depends(get_auth_service),
):
    service.logout(user.id, body.refresh_token, ip_address=client_ip(request))
    return Response(status_code=204)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(authenticated_user)):
    return UserOut.from_domain(user)


@router.post("/change-password", status_code=204, response_class=Response)
def change_password(
    body: ChangePasswordRequest,
    user: User = Depends(authenticated_user),
    service: AuthService = Depends(get_auth_service),
):
    service.change_password(user.id, body.current_password, body.new_password)
    return Response(status_code=204)
