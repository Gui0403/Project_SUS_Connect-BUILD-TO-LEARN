"""Os adaptadores REAIS de senha (Argon2) e de token (JWT).

Os testes dos services usam fakes e nunca passam por aqui. Estes cobrem o que só o adaptador real faz,
inclusive a regressão do `PyJWKError` (um `except` com a classe errada deixava um token inválido virar 500).
"""

import base64
import json
import uuid
from datetime import datetime, timedelta, timezone

import jwt
import pytest

from app.config import settings
from app.domain.errors import AuthenticationError
from app.infrastructure.security import (
    Argon2PasswordHasher,
    JwtTokenService,
    burn_password_check,
    decode_access_token,
    hash_password,
    hash_refresh_token,
    new_refresh_token,
    verify_password,
)

PASSWORD = "Str0ng-Test-Pass!"


def _in_five_minutes() -> datetime:
    return datetime.now(timezone.utc) + timedelta(minutes=5)


def _encode(payload: dict, secret: str | None = None) -> str:
    return jwt.encode(
        payload, secret or settings.jwt_secret, algorithm=settings.jwt_algorithm
    )


def _b64decode(part: str) -> bytes:
    return base64.urlsafe_b64decode(part + "=" * (-len(part) % 4))


def _b64encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


# ---------------------------------------------------------------- JWT: o que deve ser aceito
def test_access_token_round_trip_returns_the_user_id():
    service, user_id = JwtTokenService(), uuid.uuid4()
    assert (
        service.decode_access_token(service.create_access_token(user_id, "DOCTOR"))
        == user_id
    )


def test_access_token_carries_subject_role_and_timestamps():
    user_id = uuid.uuid4()
    payload = decode_access_token(
        JwtTokenService().create_access_token(user_id, "ADMIN")
    )
    assert payload["sub"] == str(user_id) and payload["role"] == "ADMIN"
    assert {"exp", "iat", "jti"} <= set(payload)


def test_every_access_token_has_a_unique_id():
    service, user_id = JwtTokenService(), uuid.uuid4()
    first = decode_access_token(service.create_access_token(user_id, "DOCTOR"))
    second = decode_access_token(service.create_access_token(user_id, "DOCTOR"))
    assert first["jti"] != second["jti"]


# ---------------------------------------------------------------- JWT: tudo o que deve virar AuthenticationError
def test_garbage_token_is_rejected_as_authentication_error():
    with pytest.raises(AuthenticationError):
        JwtTokenService().decode_access_token("token.invalido.aqui")


def test_empty_token_is_rejected():
    with pytest.raises(AuthenticationError):
        JwtTokenService().decode_access_token("")


def test_expired_token_is_rejected():
    expired = _encode(
        {
            "sub": str(uuid.uuid4()),
            "exp": datetime.now(timezone.utc) - timedelta(minutes=1),
        }
    )
    with pytest.raises(AuthenticationError):
        JwtTokenService().decode_access_token(expired)


def test_token_signed_with_another_secret_is_rejected():
    forged = _encode(
        {"sub": str(uuid.uuid4()), "exp": _in_five_minutes()},
        secret="outro-segredo-longo-o-bastante-0123456789",
    )
    with pytest.raises(AuthenticationError):
        JwtTokenService().decode_access_token(forged)


def test_token_with_a_tampered_payload_is_rejected():
    service = JwtTokenService()
    header, payload, signature = service.create_access_token(
        uuid.uuid4(), "RECEPTIONIST"
    ).split(".")
    claims = json.loads(_b64decode(payload))
    claims["role"] = "ADMIN"  # tentativa de escalar privilégio
    tampered = ".".join([header, _b64encode(json.dumps(claims).encode()), signature])
    with pytest.raises(AuthenticationError):
        service.decode_access_token(tampered)


def test_unsigned_token_is_rejected():
    unsigned = jwt.encode(
        {"sub": str(uuid.uuid4()), "exp": _in_five_minutes()},
        key=None,
        algorithm="none",
    )
    with pytest.raises(AuthenticationError):
        JwtTokenService().decode_access_token(unsigned)


def test_token_without_a_subject_is_rejected():
    with pytest.raises(AuthenticationError):
        JwtTokenService().decode_access_token(_encode({"exp": _in_five_minutes()}))


def test_token_with_a_subject_that_is_not_a_uuid_is_rejected():
    with pytest.raises(AuthenticationError):
        JwtTokenService().decode_access_token(
            _encode({"sub": "nao-e-uuid", "exp": _in_five_minutes()})
        )


# ---------------------------------------------------------------- refresh token
def test_refresh_tokens_are_unique_and_long():
    first, second = new_refresh_token(), new_refresh_token()
    assert first != second and len(first) >= 40


def test_refresh_token_hash_is_a_stable_sha256_hex():
    token = new_refresh_token()
    digest = hash_refresh_token(token)
    assert digest == hash_refresh_token(token)
    assert len(digest) == 64 and int(digest, 16) >= 0
    assert digest != hash_refresh_token(new_refresh_token())


def test_refresh_token_lifetime_follows_the_settings():
    assert JwtTokenService().refresh_token_ttl == timedelta(
        days=settings.refresh_token_expire_days
    )


# ---------------------------------------------------------------- Argon2
def test_hash_is_argon2id_and_never_contains_the_password():
    hashed = hash_password(PASSWORD)
    assert hashed.startswith("$argon2id$") and PASSWORD not in hashed


def test_the_same_password_hashes_differently_each_time():
    assert hash_password(PASSWORD) != hash_password(PASSWORD)  # sal aleatório


def test_verify_accepts_the_right_password_and_rejects_the_wrong_one():
    hasher = Argon2PasswordHasher()
    hashed = hasher.hash(PASSWORD)
    assert hasher.verify(PASSWORD, hashed) is True
    assert hasher.verify("senha-errada-123", hashed) is False


def test_verify_returns_false_for_a_malformed_hash_instead_of_raising():
    assert verify_password(PASSWORD, "isto-nao-e-um-hash") is False
    assert verify_password(PASSWORD, "") is False


def test_burn_spends_time_like_a_real_check_and_returns_nothing():
    assert burn_password_check() is None
    assert Argon2PasswordHasher().burn() is None
