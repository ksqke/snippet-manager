CREATE TABLE tags (
    id   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    CONSTRAINT tags_name_key UNIQUE (name)
);

-- Prefix lookups for GET /api/tags (autocomplete) regardless of DB collation.
CREATE INDEX tags_name_pattern_idx ON tags (name text_pattern_ops);
