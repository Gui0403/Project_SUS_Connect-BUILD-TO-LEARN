# Deploy no Render

O arquivo `render.yaml` (Blueprint) na raiz cria três recursos no plano gratuito:

| Recurso | O que é |
| --- | --- |
| `sus-connect-db` | PostgreSQL 16 |
| `sus-connect-api` | API (Docker, a partir de `apps/api/Dockerfile`) |
| `sus-connect-web` | Frontend Next.js (`npm ci && npm run build`, depois `next start`) |

Os dois serviços usam `autoDeployTrigger: checksPass`: o Render só publica um commit da `main` depois que o CI do GitHub (testes, lint, build e E2E) passar.

## Passo a passo

1. Faça o push da `main` e confira na aba **Actions** do GitHub que o CI ficou verde.
2. No Render: **New > Blueprint**, conecte o GitHub e escolha este repositório.
3. Preencha as variáveis pedidas:
   - `FIRST_ADMIN_EMAIL`: e-mail do administrador.
   - `FIRST_ADMIN_PASSWORD`: senha forte. A troca é obrigatória no primeiro acesso.
   - `API_INTERNAL_URL`: endereço público da API, por exemplo `https://sus-connect-api.onrender.com`. Se o Render der outro nome ao serviço, corrija depois em **sus-connect-web > Environment** e faça um novo deploy.
4. Aplique o Blueprint. A API roda as migrações e cria o administrador ao subir.
5. Abra o endereço do `sus-connect-web` e entre com o administrador.

O `JWT_SECRET` é gerado pelo Render. O comando `seed-demo` não roda em produção (`APP_ENV=production`): crie profissionais e usuários pela tela de administração.

## Limitações do plano gratuito

- Os serviços dormem após 15 minutos sem acesso. O primeiro acesso depois disso demora cerca de 1 minuto.
- Os arquivos de exame ficam no disco do serviço e **se perdem** a cada deploy, reinício ou pausa. Disco persistente só existe nos planos pagos.
- O Postgres gratuito expira 30 dias após a criação (e é apagado 14 dias depois, se não for atualizado). Não há backup.
- Serviços gratuitos não recebem tráfego da rede privada: por isso o frontend chama a API pelo endereço público.
- A API fica exposta na internet. Como o navegador nunca fala com ela diretamente (padrão BFF), isso só afeta a confiança no IP registrado na auditoria (`FORWARDED_ALLOW_IPS`).

Use somente dados fictícios.
