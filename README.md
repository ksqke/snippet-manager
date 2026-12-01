# Snippet Manager

Менеджер сниппетов кода с полнотекстовым поиском.

**Стек:** Go 1.26+ · PostgreSQL 16 · React 18 · Monaco

## Что уже есть

- **Go API** на `net/http` + chi + pgx: auth с JWT/refresh-ротацией, CRUD сниппетов, FTS-поиск, теги, звёздочки, share-ссылки и экспорт.
- **Scalar API reference** на `/docs` и OpenAPI 3.0-спека на `/openapi.yaml`.
- **PostgreSQL 16**: миграции для users, snippets, tags, snippet_tags, share_links, stars, refresh_tokens; FTS и trigram-индексы.
- **Frontend** на React 18 + TypeScript + Vite + Tailwind: три ключевых экрана из `docs/design/`, подключённые к API.
- **Auth UI**: вход/регистрация, refresh-сессия, выход; защищённые сценарии (редактор, звёзды, личные списки).
- **All-in-one Docker**: Go раздаёт собранный React, API и Scalar на одном origin.

## Quickstart

### 1. База и API

```bash
cp .env.example .env     # JWT-секреты и порты
docker compose up -d postgres
docker compose run --rm migrate
make run
```

API: http://localhost:8080 · healthcheck: http://localhost:8080/healthz · API Reference: http://localhost:8080/docs

Если хочешь всё, включая фронтенд, в одном контейнере:

```bash
docker compose up --build -d
```

Приложение: http://localhost:8080 · API Reference: http://localhost:8080/docs

В этом режиме Go раздаёт `web/dist`, поэтому React, API и Scalar находятся на одном origin. Это же основной вариант для Render.

Если порты заняты: `POSTGRES_PORT=55432 API_PORT=8082 docker compose up --build -d`.

Остановить: `docker compose down`.

### 2. Frontend для разработки

Docker-образ собирает фронтенд сам. Для HMR запускай Vite отдельно:

```bash
cd web
pnpm install
pnpm dev
```

Приложение: http://localhost:5173 · API проксируется на `http://127.0.0.1:8080/api`.

### 3. Демо-данные

После миграций:

```bash
make seed
# или
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/seed.sql
```

Скрипт идемпотентный: создаёт демо-пользователей, 7 публичных и 1 приватный сниппет, теги, звёзды и share-ссылку. Для входа: `alex@example.com` / `correct-horse-battery`.

### 4. Проверки

```bash
make test          # go test ./...
make test-race     # go test -race ./...
make vet           # go vet ./...
cd web && pnpm typecheck && pnpm build
```

## API

База: `/api`. Ошибки — **RFC 7807** (`application/problem+json`).

Интерактивная документация — **Scalar** на [http://localhost:8080/docs](http://localhost:8080/docs); исходная OpenAPI-спека — `/openapi.yaml`. UI подтягивает Scalar с CDN, а спецификация и HTML отдаются самим сервером.

Сервер для кнопки «Try it» по умолчанию берётся из origin запроса, поэтому на Render `https://<service>.onrender.com/docs` ходит в свой же API. Если документация и API живут на разных origin, задайте `PUBLIC_API_URL` для Scalar и добавьте origin в `CORS_ORIGINS`.

| Метод | Путь | Доступ |
| --- | --- | --- |
| `POST` | `/api/auth/register` | public |
| `POST` | `/api/auth/login` | public |
| `POST` | `/api/auth/refresh` | refresh-cookie |
| `POST` | `/api/auth/logout` | refresh-cookie |
| `GET` | `/api/snippets` | public / optional auth |
| `POST` | `/api/snippets` | auth |
| `GET` | `/api/snippets/:idOrSlug` | public / owner |
| `PATCH` | `/api/snippets/:id` | owner |
| `DELETE` | `/api/snippets/:id` | owner |
| `POST` | `/api/snippets/:id/star` | auth |
| `POST` | `/api/snippets/:id/share` | owner |
| `GET` | `/api/share/:token` | public |
| `GET` | `/api/snippets/:id/export?format=file\|gist` | public file / owner gist |
| `GET` | `/api/tags` | public |
| `GET` | `/api/stats` | public / optional auth |
| `GET` | `/api/users/:username/stats` | public |
| `GET` | `/docs` | Scalar API reference |
| `GET` | `/openapi.yaml` | OpenAPI 3.0 spec |

### Auth

- Access-токен: JWT, `Authorization: Bearer …`, TTL 15 минут.
- Refresh: HttpOnly-cookie, TTL 7 дней, `Path=/api/auth`, `SameSite=Lax`.
- Refresh-ротация: в БД хранится только SHA-256 хеш текущего refresh-токена; после `/refresh` старый токен становится недействительным. Повторное использование — `401`.
- `/api/auth/logout` удаляет refresh-сессию и очищает cookie.
- Пароли — bcrypt (cost настраивается).

### Search

`GET /api/snippets` принимает:

- `q` — FTS `websearch_to_tsquery('simple', …)` по `search_vector` + `ILIKE` fallback по `title/description/code`;
- `language` — ISO-код (`go`, `typescript`, `py`…);
- `tags` — через запятую, **AND**-семантика;
- `author` — username;
- `scope` — `all` (public feed), `mine`, `starred`;
- `sort` — `best` (relevance; alias `relevance`), `newest` (alias `date`), `stars`, `title`;
- `cursor` — opaque keyset-cursor из `next_cursor`;
- `limit` — 1–100, по умолчанию 20.

Ответ:

```json
{
  "items": [],
  "next_cursor": null,
  "total": 0
}
```

### Пример

```bash
# register
curl -sS -c /tmp/snip.cookies \
  -H 'Content-Type: application/json' \
  -d '{"email":"alex@example.com","username":"alexr","password":"correct-horse-battery"}' \
  http://localhost:8080/api/auth/register

# login and capture access token
TOKEN=$(curl -sS -H 'Content-Type: application/json' \
  -d '{"email":"alex@example.com","password":"correct-horse-battery"}' \
  http://localhost:8080/api/auth/login | jq -r .access_token)

# create and search
curl -sS -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"useDebouncedValue","description":"SSR-safe hook","code":"export const x = 1\n","language":"typescript","visibility":"public","tags":["react","hooks"]}' \
  http://localhost:8080/api/snippets

curl -sS 'http://localhost:8080/api/snippets?q=debounce&sort=best&limit=10'
```

## Deploy на Render

Сервис создаётся как **Web Service → Docker**; Dockerfile собирает Go, React и раздаёт всё через один порт `8080`.

Минимальные env:

```dotenv
APP_ENV=production
DATABASE_URL=postgresql://...neon...?sslmode=require
JWT_ACCESS_SECRET=<openssl rand -hex 32>
JWT_REFRESH_SECRET=<openssl rand -hex 32>
COOKIE_SECURE=true
PUBLIC_BASE_URL=https://<service>.onrender.com
CORS_ORIGINS=https://<service>.onrender.com
BCRYPT_COST=10
DB_MAX_CONNS=3
```

`PUBLIC_API_URL` оставь пустым: Scalar возьмёт origin страницы `/docs`. Миграции прогони до первого запуска. Healthcheck — `/healthz`.

## Конфигурация

Все переменные читаются из окружения; локально подхватывается `.env` (см. `.env.example`).

| Переменная | Default | Назначение |
| --- | --- | --- |
| `APP_ENV` | `development` | `production` включает JSON-логи и строгую проверку секретов |
| `SERVICE_NAME` | `snip-api` | имя сервиса в логах |
| `HTTP_ADDR` | `:8080` | адрес API |
| `WEB_DIST_DIR` | `web/dist` | каталог собранного React; в Docker `/app/web` |
| `HTTP_READ_HEADER_TIMEOUT` / `HTTP_READ_TIMEOUT` / `HTTP_WRITE_TIMEOUT` / `HTTP_IDLE_TIMEOUT` | `5s` / `15s` / `30s` / `60s` | таймауты HTTP-сервера |
| `DATABASE_URL` | local postgres | pgx DSN |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | dev defaults | обязательно задать в production |
| `JWT_ISSUER` | `snip-api` | issuer JWT |
| `ACCESS_TOKEN_TTL` / `REFRESH_TOKEN_TTL` | `15m` / `168h` | TTL токенов |
| `BCRYPT_COST` | `12` | стоимость bcrypt |
| `COOKIE_NAME` / `COOKIE_PATH` | `snip_refresh` / `/api/auth` | имя и path refresh-cookie |
| `COOKIE_SECURE` | `false` | `true` в production |
| `COOKIE_SAME_SITE` | `lax` | `lax`, `strict` или `none` |
| `CORS_ORIGINS` | localhost:5173 | origins для фронтенда |
| `PUBLIC_BASE_URL` | `http://localhost:5173` | база для share-ссылок |
| `PUBLIC_API_URL` | — | override сервера для Scalar; пусто = origin запроса |
| `SHARE_TOKEN_TTL` | `168h` | дефолтный TTL share-ссылки |
| `SCALAR_CDN_URL` | jsDelivr Scalar | CDN для Scalar UI |
| `GITHUB_TOKEN` | — | серверный токен для Gist-экспорта |

## Структура backend

```text
cmd/api/                 # composition root, graceful shutdown
internal/
  api/                   # chi router, healthcheck, CORS, Scalar UI, OpenAPI spec
  auth/                  # users, bcrypt, JWT, refresh rotation, middleware
  snippet/               # model, service, PostgreSQL repository, handlers
  search/                # FTS query builder, filters, keyset cursor
  share/                 # share tokens, TTL, public resolution
  export/                # file export + GitHub Gist client
  platform/
    config/              # env config
    db/                  # pgxpool
    httpx/               # JSON + RFC 7807 helpers
    apperr/              # API-facing errors
    logger/              # slog
    middleware/          # request logging, panic recovery
migrations/              # golang-migrate up/down
internal/api/openapi.yaml # source-of-truth OpenAPI 3.0 document
```

Слои: `handler → service → repository`; сервисы тестируются на in-memory fake-репозиториях.

## Frontend

Маршруты: `/`, `/?scope=mine`, `/?scope=starred`, `/new`, `/snippets/:id/edit`, `/s/:slug`, `/share/:token`.

- **API-клиент**: [api-client.ts](web/src/lib/api-client.ts) — RFC 7807, Bearer access token, автоматический refresh на `401`.
- **Auth**: Zustand-store в [auth-store.ts](web/src/features/auth/auth-store.ts), bootstrap через refresh-cookie, диалог входа/регистрации.
- **Data**: TanStack Query hooks в [queries.ts](web/src/features/snippets/queries.ts) работают с реальным API; mock-сервис удалён.
- **Dev proxy**: Vite проксирует `/api` на `http://127.0.0.1:8080`, поэтому cookies живут на origin фронтенда. Переопределение — `VITE_API_PROXY_TARGET` в `web/.env` (см. `web/.env.example`).
- **Split deployment**: задайте `VITE_API_URL=https://api.example.com` при сборке.

Локально:

```bash
cd web
pnpm install
pnpm dev
```

API должен быть запущен на `:8080` (или измените `VITE_API_PROXY_TARGET`).

## Дизайн

- [01 · Поиск и фильтры](docs/design/01-search.png)
- [02 · Редактор сниппета](docs/design/02-editor.png)
- [03 · Публичная страница](docs/design/03-public.png)

Сгенерированные `docs/design/*.jsx` и `*.html` — локальные артефакты, в git не попадают.

## Вне текущего среза

- Пароль на share-ссылку: поле `password_hash` есть в БД, API/UI ещё нет.
- Per-user GitHub OAuth для Gist: сейчас используется серверный `GITHUB_TOKEN`.
- Публичная страница профиля `/u/:username`, rate limiting.
- Meilisearch-режим (`SEARCH_ENGINE`), описанный в `docs/BENCHMARK.md`.

## Docs

- [API Reference](http://localhost:8080/docs) (Scalar, когда сервер запущен)
- [OpenAPI spec](internal/api/openapi.yaml)
- [Концепция](docs/VISION.md)
- [Архитектура](docs/ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)
