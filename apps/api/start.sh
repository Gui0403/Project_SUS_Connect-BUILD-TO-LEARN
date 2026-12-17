#!/bin/sh
# Partida da API em produção (Render): migrações, ADMIN inicial (não faz nada se já existir) e servidor.
set -e
alembic upgrade head
python -m app.cli create-admin
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}"
