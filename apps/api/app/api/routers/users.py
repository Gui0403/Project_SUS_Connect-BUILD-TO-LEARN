from fastapi import APIRouter, Depends

from app.api.deps import require_roles
from app.api.schemas import UserCreate, UserOut
from app.api.services import get_user_service
from app.application.user_service import UserService
from app.domain.user import Role, User, UserData

router = APIRouter(prefix="/users", tags=["users"])


@router.post("", response_model=UserOut, status_code=201)
def create_user(
    body: UserCreate,
    _admin: User = Depends(require_roles(Role.ADMIN)),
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
