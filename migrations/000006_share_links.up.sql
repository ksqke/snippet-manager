CREATE TABLE share_links (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    snippet_id    uuid NOT NULL REFERENCES snippets (id) ON DELETE CASCADE,
    token         text NOT NULL,
    expires_at    timestamptz NOT NULL,
    password_hash text,
    CONSTRAINT share_links_token_key UNIQUE (token)
);

CREATE INDEX share_links_snippet_id_idx ON share_links (snippet_id);
