# SUS Connect

## Objetivo

Sistema educacional inspirado no conceito de Prontuário Único do SUS.

Este projeto tem como objetivo estudar:

- Arquitetura de Software
- Engenharia Assistida por IA
- Clean Architecture
- TDD
- FastAPI
- Next.js
- PostgreSQL
- Docker
- CI/CD

> Projeto educacional. Use somente dados fictícios.

## Funcionalidades

- Cadastro de pacientes, com busca ao vivo e filtro por situação
- Cadastro e edição de profissionais
- Registro de atendimentos, prontuário e prescrições
- Registro de exames (upload e download de arquivo)
- Registro de vacinas
- Linha do tempo única do paciente
- Autenticação e controle de acesso por papéis (JWT + RBAC)
- Gestão de usuários pelo administrador (criar, desativar, redefinir senha)
- Auditoria de acessos, com tela somente leitura para o administrador

## Perfis

| Perfil | O que faz |
| --- | --- |
| ADMIN | Usuários, profissionais e auditoria. Não acessa dados clínicos. |
| DOCTOR | Atendimentos, prontuário, prescrições, exames e vacinas. |
| RECEPTIONIST | Pacientes, agenda de atendimentos e anexo de exames. |

## Stack

### Backend

- Python 3, FastAPI, SQLAlchemy 2, Alembic
- PostgreSQL 16
- JWT + Argon2 (autenticação)
- Pytest

### Frontend

- Next.js 16 (App Router), React 19
- TypeScript (strict)
- TailwindCSS
- React Query
- Vitest

### Infraestrutura

- Docker
- Docker Compose

## Arquitetura

- **API** (`apps/api`): Clean Architecture em camadas: `domain` (regras de negócio puras), `application` (casos de uso), `infrastructure` (banco e arquivos) e `api` (rotas HTTP).
- **Web** (`apps/web`): Server Components por padrão. O navegador nunca vê o token: o servidor Next guarda a sessão em cookies httpOnly e repassa as chamadas para a API (BFF).
- Detalhes, decisões (ADRs) e regras de negócio: [`docs/architecture.md`](docs/architecture.md) e [`docs/claude.md`](docs/claude.md).

## Estrutura

```
sus-connect/
├── apps/
│   ├── api/       # FastAPI (testes em apps/api/tests)
│   └── web/       # Next.js (testes em apps/web/tests)
├── packages/      # código compartilhado (futuro)
├── docs/          # arquitetura e documentação
├── tests/         # testes de ponta a ponta
├── docker/        # arquivos auxiliares de infra
├── docker-compose.yml
└── .env.example
```

## Como rodar

```bash
cp .env.example .env
docker compose up --build
```

- Frontend: http://localhost:3000
- API: http://localhost:8000
- Docs da API (Swagger): http://localhost:8000/docs
- Health check: http://localhost:8000/health
- Health check do banco: http://localhost:8000/health/db

Para parar: `docker compose down` (use `-v` para apagar também o volume do banco).

Depois de atualizar dependências do frontend, recrie o container sem reaproveitar o `node_modules` antigo:

```bash
docker compose up -d --build -V web
```

### Primeiro acesso

Para desenvolvimento, crie usuários e pacientes fictícios (médica `medica@susconnect.local` e recepção `recepcao@susconnect.local`, senha `Demo-Senha-12345`):

```bash
docker compose exec api python -m app.cli seed-demo
```

Crie o administrador (e-mail e senha vêm do `.env`; a troca de senha é obrigatória no primeiro login):

```bash
docker compose exec api python -m app.cli create-admin
```

## Testes

```bash
# API (unitários e integração, com o banco do Compose)
docker compose exec api pytest

# Web (unitários, tipos e build)
docker compose exec web npm test
docker compose exec web npm run typecheck
docker compose exec web npm run lint
docker compose exec web npm run build
```

### Testes de ponta a ponta (Playwright)

Com a aplicação no ar e os usuários de demonstração criados:

```bash
docker compose exec api python -m app.cli seed-demo
cd tests/e2e
npm ci
npx playwright install chromium
npx playwright test
```

O pipeline do GitHub Actions (`.github/workflows/ci.yml`) roda tudo isso a cada push na `main`: testes da API, lint, tipos, testes e build do frontend, e o E2E.

## Deploy

Render, pelo Blueprint `render.yaml`. Passo a passo e limitações do plano gratuito em [`docs/deploy.md`](docs/deploy.md).

## Roadmap

- [x] Dia 1: Engenharia do projeto (ambiente Docker)
- [x] Dia 2: Arquitetura e docs (`docs/architecture.md`, `docs/claude.md`)
- [x] Dia 3: TDD (testes falhando, incluindo autenticação e autorização)
- [x] Dia 4: Backend (inclui autenticação JWT + RBAC)
- [x] Dia 5: Refatoração em camadas e AuditLog
- [x] Dia 6: Frontend (login, painel, pacientes, atendimentos, exames, vacinas, prescrições, administração)
- [x] Dia 7: CI/CD e deploy
  - [x] Lint configurado (ESLint no frontend)
  - [x] Testes de ponta a ponta (Playwright)
  - [x] Pipeline no GitHub Actions: testes, lint, build e E2E (configurado; falta a primeira execução verde)
  - [x] Deploy no Render (Blueprint pronto; falta criar os serviços)
