# PayFlow API

API REST para gerenciamento de pagamentos multi-gateway, com fallback por prioridade, controle de acesso por roles e documentacao via Swagger.

## Status dos requisitos do teste

- [x] MySQL como banco
- [x] Respostas em JSON
- [x] ORM (Lucid)
- [x] Validacao com VineJS
- [x] Rotas publicas e privadas do desafio
- [x] Roles (ADMIN, MANAGER, FINANCE, USER)
- [x] Fallback entre gateways por prioridade
- [x] Reembolso com validacao de role
- [x] Docker Compose (app + mysql + mocks)
- [x] TDD com testes funcionais por modulo
- [x] README detalhado de instalacao, uso e rotas

## Stack

- Node.js 24
- AdonisJS 7
- MySQL
- VineJS
- adonis-autoswagger
- Japa (testes)

## Requisitos locais

- Node.js >= 24
- npm
- MySQL 8+ (para execucao sem Docker)
- Docker + Docker Compose (opcional, recomendado)

## Configuracao (sem Docker)

1. Instale dependencias:

```bash
npm ci
```

2. Configure ambiente:

```bash
cp .env.example .env
```

3. Ajuste os dados do banco no `.env` se necessario.

4. Rode migrations:

```bash
node ace migration:run
```

5. Rode seeders:

```bash
node ace db:seed --files=database/seeders/gateway_seeder.ts
node ace db:seed --files=database/seeders/user_seeder.ts
```

6. Suba a API:

```bash
npm run dev
```

## Execucao com Docker Compose

Subir tudo:

```bash
docker compose up --build
```

Parar e remover volumes:

```bash
docker compose down -v
```

Endpoints locais:

- API: `http://localhost:3333`
- Swagger UI: `http://localhost:3333/docs`
- Swagger JSON: `http://localhost:3333/swagger`
- Gateway mock 1: `http://localhost:3001`
- Gateway mock 2: `http://localhost:3002`

- esta [Collection](https://api.postman.com/collections/37798616-3e618a0f-a01b-4186-9b99-dec8d1affbb9) para você usar no Postman, no Insomnia ou em outras ferramentas de sua preferência (em projetos reais, não versione chaves de acesso no repositório);
- no arquivo [multigateways_payment_api.json](https://github.com/BeMobile/desafio-back-end/blob/main/multigateways_payment_api.json), contido neste repositório.
## Credenciais e dados iniciais

Seeder de usuario:

- Email: `admin@payflow.local`
- Senha: `123456`
- Role: `ADMIN`

Gateways seedados:

- `Gateway 1` (prioridade 1, ativo)
- `Gateway 2` (prioridade 2, ativo)

## Rotas implementadas

### Publicas

- `POST /auth/login`
- `POST /purchases`

### Privadas

Gateways:

- `GET /gateways`
- `PATCH /gateways/:id/active`
- `PATCH /gateways/:id/priority`

Usuarios:

- `GET /users`
- `POST /users`
- `GET /users/:id`
- `PUT /users/:id`
- `DELETE /users/:id`

Produtos:

- `GET /products`
- `POST /products`
- `GET /products/:id`
- `PUT /products/:id`
- `DELETE /products/:id`

Clientes:

- `GET /clients`
- `GET /clients/:id`

Compras/Transacoes:

- `GET /transactions`
- `GET /transactions/:id`
- `POST /transactions/:id/refund`

## Matriz de permissao por role

- `ADMIN`: acesso total
- `MANAGER`: CRUD de usuarios e produtos
- `FINANCE`: CRUD de produtos + reembolso
- `USER`: sem acesso aos CRUDs de usuarios/produtos e sem reembolso

Regras aplicadas:

- Gateways: apenas `ADMIN`
- Users: `ADMIN`, `MANAGER`
- Products: `ADMIN`, `MANAGER`, `FINANCE`
- Refund: `ADMIN`, `FINANCE`
- Clients e Transactions (listagem/detalhe): autenticado

## Fluxo de pagamento multi-gateway

Ao criar compra (`POST /purchases`):

1. A API valida itens e calcula o valor no backend.
2. Cria transacao local com status `PENDING`.
3. Busca gateways ativos ordenados por `priority`.
4. Tenta cobrar em sequencia (fallback).
5. Se algum gateway aprovar:
   - salva `gateway_id`, `external_id`, status `APPROVED`
   - retorna sucesso
6. Se todos falharem:
   - marca status `FAILED`
   - retorna `422` com tentativas

## Reembolso

`POST /transactions/:id/refund`

- So permite transacoes `APPROVED`.
- Bloqueia transacao ja reembolsada.
- Chama o mesmo gateway de origem da compra.
- Em sucesso, marca status `REFUNDED`.

## Testes (TDD)

Executar testes:

```bash
npm test
```

Typecheck:

```bash
npm run typecheck
```

Suites funcionais por modulo:

- `tests/functional/auth/login.spec.ts`
- `tests/functional/purchases/purchases.spec.ts`
- `tests/functional/transactions/refund.spec.ts`
- `tests/functional/gateways/gateways.spec.ts`
- `tests/functional/users/users.spec.ts`
- `tests/functional/products/products.spec.ts`

## Swagger

- Documentacao acessivel em `/docs`.
- JSON OpenAPI em `/swagger`.
- Endpoints de login, compra, CRUDs e reembolso documentados com exemplos de request/response.

## Sobre o mock dos gateways

Em `15/03/2026`, a imagem publica `matheusprotzen/gateways-mock` estava em restart loop.

Por isso o projeto usa um mock local compativel em:

- `docker/gateways-mock/Dockerfile`
- `docker/gateways-mock/server.mjs`

Esse mock nao popula o banco da aplicacao. Ele apenas simula APIs externas de pagamento/reembolso.

## Referencias do desafio

- Enunciado e collection: `multigateways_payment_api.json`
- Documento base da BeTalent: <https://github.com/BeMobile/desafio-back-end>
