-- pg_trgm backs the GIN trigram index on snippets.code (substring/LIKE search).
CREATE EXTENSION IF NOT EXISTS pg_trgm;
