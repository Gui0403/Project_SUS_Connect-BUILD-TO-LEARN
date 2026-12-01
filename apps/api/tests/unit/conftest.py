"""Os testes unitários não usam banco.

O conftest.py da pasta acima declara duas fixtures `autouse` (preparar o banco de testes e esvaziar as
tabelas antes de cada teste). Aqui elas são substituídas por versões vazias: assim os testes unitários
rodam em milissegundos e passam até com o Postgres desligado.
"""

import pytest


@pytest.fixture(scope="session", autouse=True)
def _database():
    yield  # sem banco, sem migrações


@pytest.fixture(autouse=True)
def _clean_tables():
    yield  # nada para limpar
