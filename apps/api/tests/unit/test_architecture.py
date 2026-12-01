"""Protege a regra de dependência da Clean Architecture.

domain      -> não conhece framework, banco nem outras camadas
application -> conhece só o domínio (e nunca framework, banco ou a camada api)
"""

import ast
from pathlib import Path

import pytest

APP_DIR = Path(__file__).resolve().parents[2] / "app"

_LIBS = (
    "sqlalchemy",
    "fastapi",
    "pydantic",
    "starlette",
    "jwt",
    "argon2",
    "alembic",
    "psycopg",
)

FORBIDDEN = {
    "domain": _LIBS + ("app.infrastructure", "app.api", "app.application"),
    "application": _LIBS + ("app.infrastructure", "app.api"),
}


def _imported_modules(path: Path):
    tree = ast.parse(path.read_text(encoding="utf-8"))
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                yield alias.name
        elif isinstance(node, ast.ImportFrom) and node.module and node.level == 0:
            yield node.module


def _violations(layer: str) -> list[str]:
    found = []
    for path in sorted((APP_DIR / layer).rglob("*.py")):
        for module in _imported_modules(path):
            for forbidden in FORBIDDEN[layer]:
                if module == forbidden or module.startswith(forbidden + "."):
                    found.append(f"{path.relative_to(APP_DIR)} importa {module}")
    return found


@pytest.mark.parametrize("layer", ["domain", "application"])
def test_layer_does_not_import_forbidden_modules(layer):
    violations = _violations(layer)
    assert not violations, "Violação da regra de dependência:\n" + "\n".join(violations)

def test_api_layer_reaches_infrastructure_only_through_services():
    """Routers, schemas e dependências não conhecem o banco: só `api/services.py` faz a fiação."""
    violations = []
    for path in sorted((APP_DIR / "api"). rglob("*.py")):
        if path.name == "services.py":
            continue
        for module in _imported_modules(path):
            if module == "app.infrastructure" or module.startswith("app.infrastructure."):
                violations.append(f"{path.relative_to(APP_DIR)} importa {module}")
    assert not violations, "A camada api acessou a infraestrutura diretamente:\n" + "\n".join(violations)
