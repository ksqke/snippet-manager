CREATE TABLE snippets (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title         text NOT NULL,
    description   text NOT NULL DEFAULT '',
    code          text NOT NULL,
    language      text NOT NULL,
    visibility    text NOT NULL DEFAULT 'private',
    slug          text NOT NULL,
    search_vector tsvector GENERATED ALWAYS AS (
        to_tsvector(
            'simple',
            coalesce(title, '') || ' ' ||
            coalesce(description, '') || ' ' ||
            coalesce(code, '')
        )
    ) STORED,
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT snippets_visibility_check CHECK (visibility IN ('public', 'private')),
    CONSTRAINT snippets_slug_key UNIQUE (slug)
);

-- Indexes from docs/ARCHITECTURE.md ("Модель данных").
CREATE INDEX snippets_search_vector_gin ON snippets USING GIN (search_vector);
CREATE INDEX snippets_code_trgm_gin ON snippets USING GIN (code gin_trgm_ops);
CREATE INDEX snippets_language_visibility_idx ON snippets (language, visibility);

-- Supporting access paths for the API: /me + /u/:username listing and the
-- public feed with cursor pagination (created_at, id).
CREATE INDEX snippets_user_id_created_at_idx ON snippets (user_id, created_at DESC, id DESC);
CREATE INDEX snippets_public_feed_idx ON snippets (created_at DESC, id DESC)
    WHERE visibility = 'public';
