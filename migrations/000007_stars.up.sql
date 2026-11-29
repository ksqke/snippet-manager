CREATE TABLE stars (
    user_id    uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    snippet_id uuid NOT NULL REFERENCES snippets (id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, snippet_id)
);

-- Star counts and "who starred this snippet".
CREATE INDEX stars_snippet_id_idx ON stars (snippet_id);
