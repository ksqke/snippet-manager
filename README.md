# Snippet Manager

Менеджер сниппетов кода с полнотекстовым поиском.

**Стек:** Go · PostgreSQL · React · Monaco

## Что уже есть

- SQL-миграции для PostgreSQL 16 (`migrations/`): users, snippets, tags, snippet_tags, share_links, stars, FTS/trigram-индексы.
- Frontend на React 18 + TypeScript + Vite + Tailwind: три ключевых экрана из `docs/design/`.
- Mock-слой API с типами и TanStack Query — контракт для будущего Go-бэкенда.

## Quickstart

### Frontend

```bash
cd web
pnpm install
pnpm dev
```

Приложение: http://localhost:5173

```bash
pnpm typecheck   # tsc --noEmit
pnpm build       # production-сборка в web/dist
pnpm preview     # локальный просмотр production-сборки
```

### Миграции

Нужен PostgreSQL 16 с доступным расширением `pg_trgm`.

```bash
migrate -path migrations -database "$DATABASE_URL" up
migrate -path migrations -database "$DATABASE_URL" down 1
```

## Frontend

### Маршруты

| Маршрут | Экран |
| --- | --- |
| `/` | Discover: поиск, фильтры по языку/тегу, сортировка, cursor-пагинация |
| `/?scope=mine` | Мои сниппеты (включая приватные) |
| `/?scope=starred` | Избранное |
| `/new` | Новый сниппет |
| `/snippets/:id/edit` | Редактор сниппета |
| `/s/:slug` | Публичная страница сниппета |

Фильтры и поисковый запрос синхронизированы с URL и доступны по ссылке.

### Архитектура

```text
web/src/
  app/                    # провайдеры, роутер, query client, UI-store
  components/
    brand/                # логотип и wordmark
    layout/               # app shell, sidebar, topbar, user menu
    ui/                   # shadcn-style примитивы: button, input, select, toast, dialog
  features/
    discover/             # поиск, фильтры, результаты
    snippets/             # карточка сниппета, code preview, query hooks и mutations
    editor/               # Monaco, chrome редактора, details panel, draft hook
    public-snippet/       # публичная страница, code viewer, related
  data/                   # демо-данные
  hooks/                  # debounce, hotkey, clipboard, document title
  lib/                    # форматирование, языки, Prism, cn
  services/snippets.ts    # mock API (in-memory)
  types/                  # доменные типы
```

- **Server state:** TanStack Query — кеш, infinite query для поиска, optimistic star, инвалидация после save/delete.
- **URL state:** `useSearchParams` — `q`, `language`, `tags`, `sort`, `scope`, `author`.
- **UI state:** Zustand — мобильный drawer сайдбара.
- **Редактор:** Monaco Editor лениво загружается только на `/new` и `/snippets/:id/edit`; превью и публичная страница используют Prism.
- **Дизайн-система:** токены в `tailwind.config.ts`, примитивы в `components/ui`, никаких «магических» цветов в разметке без необходимости.

### Mock API

`web/src/services/snippets.ts` реализует контракт поиска/чтения/создания/обновления/удаления, share-ссылки и звёздочек. Данные живут в памяти и сбрасываются при перезагрузке страницы. При появлении Go API заменяется реализация сервиса, компоненты и query hooks остаются.

## Дизайн

- [01 · Поиск и фильтры](docs/design/01-search.png)
- [02 · Редактор сниппета](docs/design/02-editor.png)
- [03 · Публичная страница](docs/design/03-public.png)

Сгенерированные `docs/design/*.jsx` и `*.html` — локальные артефакты, в git не попадают.

## Вне текущего среза

- Go API и auth (JWT/refresh) — следующие шаги.
- GitHub Gist / import, коллекции, Pro-план, follow, лицензии — сознательно не реализованы: их нет в `docs/*.md`.
- Пароль на share-ссылку — поле в БД есть, UI появится вместе с API.

## Docs

- [Концепция](docs/VISION.md)
- [Архитектура](docs/ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)
