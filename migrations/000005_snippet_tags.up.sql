CREATE TABLE snippet_tags (
    snippet_id uuid NOT NULL REFERENCES snippets (id) ON DELETE CASCADE,
    tag_id     uuid NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
    PRIMARY KEY (snippet_id, tag_id)
);

-- Reverse lookup: snippets filtered by tag.
CREATE INDEX snippet_tags_tag_id_idx ON snippet_tags (tag_id);
