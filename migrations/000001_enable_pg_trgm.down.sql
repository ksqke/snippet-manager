-- NOTE: extensions are database-wide. If pg_trgm is shared with other
-- schemas, remove this DROP and manage the extension outside migrations.
DROP EXTENSION IF EXISTS pg_trgm;
