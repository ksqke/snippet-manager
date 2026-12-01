Стек
Слой	Технология	Обоснование
Backend	Go 1.26+, net/http + chi, pgx	Лёгкий, быстрый, минимум зависимостей
БД	PostgreSQL 16 + tsvector/pg_trgm	Full-text search из коробки, без отдельного сервиса
Frontend	React 18 + TypeScript + Vite	Стандарт, быстрая сборка
Редактор	Monaco Editor (@monaco-editor/react)	Подсветка ~100 языков из коробки, автодополнение
UI	TailwindCSS + shadcn/ui	Быстро, аккуратно
Auth	JWT (access) + refresh-куки с серверной ротацией, bcrypt	Просто, без сторонних сервисов
Миграции	golang-migrate	Декларативно

Альтернатива Meilisearch — опционально, как «второй режим поиска» для демонстрации бенчмарка (см. раздел 9).



Модель данных (PostgreSQL)
sql

users (id, email, password_hash, username, created_at)

snippets (
  id uuid pk,
  user_id fk,
  title text,
  description text,
  code text,
  language text,          -- iso-код: go, ts, py...
  visibility text,        -- 'public' | 'private'
  slug text unique,       -- для /s/:slug
  search_vector tsvector, -- generated: to_tsvector('simple', title||' '||description||' '||code)
  created_at, updated_at
)

tags (id, name unique)
snippet_tags (snippet_id, tag_id)  -- M2M

share_links (id, snippet_id, token, expires_at, password_hash nullable)

stars (user_id, snippet_id)

refresh_tokens (id, user_id fk, token_hash unique, expires_at, created_at)
-- хеши refresh-токенов; старый токен удаляется при ротации

-- индексы
CREATE INDEX ON snippets USING GIN (search_vector);
CREATE INDEX ON snippets USING GIN (code gin_trgm_ops);  -- для LIKE/подстрок
CREATE INDEX ON snippets (language, visibility);

    'simple' конфиг для FTS — потому что код содержит идентификаторы, а не естественный язык; стемминг только мешает. Для описаний можно отдельный tsvector с english.

API (REST, версия v1)
text

POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/refresh
POST   /api/auth/logout

GET    /api/snippets?q=&language=&tags=&sort=&cursor=
POST   /api/snippets
GET    /api/snippets/:id
PATCH  /api/snippets/:id
DELETE /api/snippets/:id

POST   /api/snippets/:id/share      -> {url, expires_at}
GET    /api/share/:token            -> публичный read-only

GET    /api/snippets/:id/export?format=file|gist
GET    /api/tags                    -> автокомплит тегов
GET    /api/stats                   -> счётчики библиотеки/пользователя
GET    /api/users/:username/stats   -> публичная статистика автора
POST   /api/snippets/:id/star

Формат ошибок — RFC 7807 (application/problem+json).



Frontend

Страницы:

    / — лента публичных + поиск (главный экран).

    /new, /snippets/:id/edit — редактор с Monaco.

    /s/:slug — публичный просмотр.

    /share/:token — шаринг.

    /u/:username — профиль.

    /me — дашборд.

Компоненты:

    CodeEditor (Monaco, тема, выбор языка, lazy-load).

    SearchBar с дебаунсом (300 мс) + URL-sync фильтров (shareable search).

    TagInput с автокомплитом.

    SnippetCard с превью кода (первые 5 строк) и бейджами языка/тегов.

Состояние: TanStack Query (кэш + инвалидация после мутаций), Zustand для UI-стейта.



Backend-структура (Go)
text

cmd/api/main.go
internal/
  auth/         # jwt, middleware, password
  snippet/      # handler, service, repo
  search/       # FTS-запросы, query builder
  share/        # токены, TTL
  export/       # file, gist (клиент GitHub)
  platform/     # db, config, logger (slog), errors
migrations/

Слои: handler → service → repository. Репозиторий — интерфейс, тесты сервиса на моках.
