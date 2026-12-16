import uuid
from dataclasses import asdict

from fastapi import APIRouter, Depends, Response

from app.api.deps import require_roles
from app.api.pagination import Page, PageParams
from app.api.schemas import PasswordResetIn, UserCreate, UserOut
from app.api.services import get_user_admin_service, get_user_service
from app.application.user_admin_service import UserAdminService
from app.application.user_service import UserService
from app.domain.user import Role, User, UserData

router = APIRouter(prefix="/users", tags=["users"])

admin_only = require_roles(Role.ADMIN)


@router.get("", response_model=Page[UserOut])
def list_users(
    page: PageParams = Depends(),
    _admin: User = Depends(admin_only),
    service: UserAdminService = Depends(get_user_admin_service),
):
    users, total = service.list(page.limit, page.offset)
    return Page[UserOut](
        items=[UserOut.from_domain(user) for user in users],
        total=total,
        limit=page.limit,
        offset=page.offset,
    )


@router.post("", response_model=UserOut, status_code=201)
def create_user(
    body: UserCreate,
    _admin: User = Depends(admin_only),
    service: UserService = Depends(get_user_service),
):
    user = service.create(
        UserData(
            email=body.email,
            password=body.password,
            full_name=body.full_name,
            role=body.role,
            doctor_id=body.doctor_id,
            must_change_password=True,  # senha definida pelo ADMIN: o usuário deve trocá-la
        )
    )
    return UserOut.from_domain(user)


@router.get("/{user_id}", response_model=UserOut)
def get_user(
    user_id: uuid.UUID,
    _admin: User = Depends(admin_only),
    service: UserAdminService = Depends(get_user_admin_service),
):
    return UserOut.from_domain(service.get(user_id))


@router.post("/{user_id}/deactivate", response_model=UserOut)
def deactivate_user(
    user_id: uuid.UUID,
    admin: User = Depends(admin_only),
    service: UserAdminService = Depends(get_user_admin_service),
):
    """UC23: desativa e revoga os refresh tokens. O login passa a ser recusado."""
    return UserOut.from_domain(service.deactivate(admin.id, user_id))


@router.post("/{user_id}/reset-password", status_code=204, response_class=Response)
def reset_password(
    user_id: uuid.UUID,
    body: PasswordResetIn,
    _admin: User = Depends(admin_only),
    service: UserAdminService = Depends(get_user_admin_service),
):
    """UC25: senha temporária definida pelo ADMIN. A pessoa troca no próximo acesso."""
    service.reset_password(user_id, body.password)
    return Response(status_code=204)
