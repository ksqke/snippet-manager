package snippet

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/ksqke/snippet-manager/internal/platform/apperr"
	"github.com/ksqke/snippet-manager/internal/search"
)

type PostgresRepository struct {
	pool *pgxpool.Pool
}

func NewPostgresRepository(pool *pgxpool.Pool) *PostgresRepository {
	return &PostgresRepository{pool: pool}
}

func (r *PostgresRepository) Create(ctx context.Context, snippet *Snippet, tags []string) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin create snippet: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	err = tx.QueryRow(
		ctx,
		`INSERT INTO snippets (id, user_id, title, description, code, language, visibility, slug)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		 RETURNING created_at, updated_at`,
		snippet.ID,
		snippet.UserID,
		snippet.Title,
		snippet.Description,
		snippet.Code,
		snippet.Language,
		snippet.Visibility,
		snippet.Slug,
	).Scan(&snippet.CreatedAt, &snippet.UpdatedAt)
	if err != nil {
		return mapSnippetWriteError(err, "insert snippet")
	}

	if err := replaceTags(ctx, tx, snippet.ID, tags); err != nil {
		return err
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit create snippet: %w", err)
	}
	return nil
}

func (r *PostgresRepository) GetByID(ctx context.Context, id uuid.UUID, viewerID *uuid.UUID) (Snippet, error) {
	return r.get(ctx, "s.id = $1", id, viewerID)
}

func (r *PostgresRepository) GetByIDOrSlug(ctx context.Context, ref string, viewerID *uuid.UUID) (Snippet, error) {
	if id, err := uuid.Parse(ref); err == nil {
		return r.get(ctx, "s.id = $1", id, viewerID)
	}
	return r.get(ctx, "s.slug = $1", ref, viewerID)
}

func (r *PostgresRepository) get(ctx context.Context, predicate string, value any, viewerID *uuid.UUID) (Snippet, error) {
	args := []any{value}
	starredExpr := "false"
	if viewerID != nil {
		args = append(args, *viewerID)
		starredExpr = `EXISTS (
			SELECT 1 FROM stars star_self
			WHERE star_self.snippet_id = s.id AND star_self.user_id = $2
		)`
	}

	query := fmt.Sprintf(`
SELECT
  s.id, s.user_id, s.title, s.description, s.code, s.language,
  s.visibility, s.slug, s.created_at, s.updated_at,
  (SELECT count(*)::int FROM stars star_rows WHERE star_rows.snippet_id = s.id) AS stars,
  COALESCE(array_agg(DISTINCT tg.name) FILTER (WHERE tg.name IS NOT NULL), '{}'::text[]) AS tags,
  u.id AS author_id,
  u.username AS author_username,
  %s AS starred
FROM snippets s
JOIN users u ON u.id = s.user_id
LEFT JOIN snippet_tags stg ON stg.snippet_id = s.id
LEFT JOIN tags tg ON tg.id = stg.tag_id
WHERE %s
GROUP BY s.id, u.id
`, starredExpr, predicate)

	var snippet Snippet
	err := r.pool.QueryRow(ctx, query, args...).Scan(
		&snippet.ID,
		&snippet.UserID,
		&snippet.Title,
		&snippet.Description,
		&snippet.Code,
		&snippet.Language,
		&snippet.Visibility,
		&snippet.Slug,
		&snippet.CreatedAt,
		&snippet.UpdatedAt,
		&snippet.Stars,
		&snippet.Tags,
		&snippet.Author.ID,
		&snippet.Author.Username,
		&snippet.Starred,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Snippet{}, apperr.NotFound("Snippet not found.")
		}
		return Snippet{}, fmt.Errorf("get snippet: %w", err)
	}

	return snippet, nil
}

func (r *PostgresRepository) List(ctx context.Context, params search.Params) (ListResult, error) {
	params = params.Normalize()

	statements, err := search.BuildList(params)
	if err != nil {
		return ListResult{}, apperr.Validation(map[string]string{"cursor": "Cursor is invalid for this sort order."})
	}

	var total int
	if err := r.pool.QueryRow(ctx, statements.Count.SQL, statements.Count.Args...).Scan(&total); err != nil {
		return ListResult{}, fmt.Errorf("count snippets: %w", err)
	}

	rows, err := r.pool.Query(ctx, statements.Items.SQL, statements.Items.Args...)
	if err != nil {
		return ListResult{}, fmt.Errorf("list snippets: %w", err)
	}
	defer rows.Close()

	type listRow struct {
		Snippet
		rank float64
	}

	items := make([]listRow, 0, params.Limit+1)
	for rows.Next() {
		var row listRow
		err := rows.Scan(
			&row.ID,
			&row.UserID,
			&row.Title,
			&row.Description,
			&row.Code,
			&row.Language,
			&row.Visibility,
			&row.Slug,
			&row.CreatedAt,
			&row.UpdatedAt,
			&row.rank,
			&row.Stars,
			&row.Starred,
			&row.Tags,
			&row.Author.ID,
			&row.Author.Username,
		)
		if err != nil {
			return ListResult{}, fmt.Errorf("scan snippet: %w", err)
		}
		items = append(items, row)
	}
	if err := rows.Err(); err != nil {
		return ListResult{}, fmt.Errorf("iterate snippets: %w", err)
	}

	var nextCursor *string
	if len(items) > params.Limit {
		items = items[:params.Limit]
		last := items[len(items)-1]

		cursor := search.Cursor{Sort: params.Sort, ID: last.ID}
		switch {
		case params.Sort == search.SortNewest:
			createdAt := last.CreatedAt
			cursor.CreatedAt = &createdAt
		case params.Sort == search.SortTitle:
			title := strings.ToLower(last.Title)
			cursor.Title = &title
		case params.Sort == search.SortBest && strings.TrimSpace(params.Query) != "":
			rank := last.rank
			cursor.Rank = &rank
		default:
			stars := last.Stars
			cursor.Stars = &stars
		}

		encoded, err := search.EncodeCursor(cursor)
		if err != nil {
			return ListResult{}, fmt.Errorf("encode cursor: %w", err)
		}
		nextCursor = &encoded
	}

	result := ListResult{
		Items:      make([]Snippet, 0, len(items)),
		NextCursor: nextCursor,
		Total:      total,
	}
	for _, item := range items {
		result.Items = append(result.Items, item.Snippet)
	}

	return result, nil
}

func (r *PostgresRepository) Update(ctx context.Context, snippet *Snippet, tags []string) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin update snippet: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	err = tx.QueryRow(
		ctx,
		`UPDATE snippets
		 SET title = $2,
		     description = $3,
		     code = $4,
		     language = $5,
		     visibility = $6,
		     updated_at = now()
		 WHERE id = $1
		 RETURNING updated_at`,
		snippet.ID,
		snippet.Title,
		snippet.Description,
		snippet.Code,
		snippet.Language,
		snippet.Visibility,
	).Scan(&snippet.UpdatedAt)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return apperr.NotFound("Snippet not found.")
		}
		return mapSnippetWriteError(err, "update snippet")
	}

	if err := replaceTags(ctx, tx, snippet.ID, tags); err != nil {
		return err
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit update snippet: %w", err)
	}
	return nil
}

func (r *PostgresRepository) Delete(ctx context.Context, id uuid.UUID, userID uuid.UUID) error {
	tag, err := r.pool.Exec(
		ctx,
		`DELETE FROM snippets WHERE id = $1 AND user_id = $2`,
		id,
		userID,
	)
	if err != nil {
		return fmt.Errorf("delete snippet: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return apperr.NotFound("Snippet not found.")
	}
	return nil
}

func (r *PostgresRepository) ToggleStar(ctx context.Context, snippetID uuid.UUID, userID uuid.UUID) (bool, int, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return false, 0, fmt.Errorf("begin toggle star: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	tag, err := tx.Exec(
		ctx,
		`DELETE FROM stars WHERE user_id = $1 AND snippet_id = $2`,
		userID,
		snippetID,
	)
	if err != nil {
		return false, 0, fmt.Errorf("delete star: %w", err)
	}

	starred := tag.RowsAffected() == 0
	if starred {
		_, err := tx.Exec(
			ctx,
			`INSERT INTO stars (user_id, snippet_id) VALUES ($1, $2)
			 ON CONFLICT DO NOTHING`,
			userID,
			snippetID,
		)
		if err != nil {
			return false, 0, fmt.Errorf("insert star: %w", err)
		}
	}

	var count int
	if err := tx.QueryRow(
		ctx,
		`SELECT count(*)::int FROM stars WHERE snippet_id = $1`,
		snippetID,
	).Scan(&count); err != nil {
		return false, 0, fmt.Errorf("count stars: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return false, 0, fmt.Errorf("commit toggle star: %w", err)
	}

	return starred, count, nil
}

func (r *PostgresRepository) SlugExists(ctx context.Context, slug string) (bool, error) {
	var exists bool
	if err := r.pool.QueryRow(
		ctx,
		`SELECT EXISTS (SELECT 1 FROM snippets WHERE slug = $1)`,
		slug,
	).Scan(&exists); err != nil {
		return false, fmt.Errorf("check slug: %w", err)
	}
	return exists, nil
}

func (r *PostgresRepository) ListTags(ctx context.Context, query string, limit int, viewerID *uuid.UUID) ([]Tag, error) {
	var viewer any
	if viewerID != nil {
		viewer = *viewerID
	}

	rows, err := r.pool.Query(
		ctx,
		`SELECT t.name,
		        count(s.id) FILTER (
		          WHERE s.visibility = 'public'
		             OR ($3::uuid IS NOT NULL AND s.user_id = $3)
		        )::int AS usage_count
		 FROM tags t
		 LEFT JOIN snippet_tags stg ON stg.tag_id = t.id
		 LEFT JOIN snippets s ON s.id = stg.snippet_id
		 WHERE ($1 = '' OR lower(t.name) LIKE $1 || '%')
		   AND EXISTS (
		     SELECT 1
		     FROM snippet_tags visible_tags
		     JOIN snippets visible_snippets ON visible_snippets.id = visible_tags.snippet_id
		     WHERE visible_tags.tag_id = t.id
		       AND (visible_snippets.visibility = 'public'
		            OR ($3::uuid IS NOT NULL AND visible_snippets.user_id = $3))
		   )
		 GROUP BY t.name
		 ORDER BY usage_count DESC, t.name ASC
		 LIMIT $2`,
		query,
		limit,
		viewer,
	)
	if err != nil {
		return nil, fmt.Errorf("list tags: %w", err)
	}
	defer rows.Close()

	tags := make([]Tag, 0)
	for rows.Next() {
		var tag Tag
		if err := rows.Scan(&tag.Name, &tag.Count); err != nil {
			return nil, fmt.Errorf("scan tag: %w", err)
		}
		tags = append(tags, tag)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate tags: %w", err)
	}
	return tags, nil
}

func replaceTags(ctx context.Context, tx pgx.Tx, snippetID uuid.UUID, tags []string) error {
	if _, err := tx.Exec(ctx, `DELETE FROM snippet_tags WHERE snippet_id = $1`, snippetID); err != nil {
		return fmt.Errorf("clear snippet tags: %w", err)
	}

	for _, name := range tags {
		var tagID uuid.UUID
		if err := tx.QueryRow(
			ctx,
			`INSERT INTO tags (name) VALUES ($1)
			 ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
			 RETURNING id`,
			name,
		).Scan(&tagID); err != nil {
			return fmt.Errorf("upsert tag %q: %w", name, err)
		}

		if _, err := tx.Exec(
			ctx,
			`INSERT INTO snippet_tags (snippet_id, tag_id) VALUES ($1, $2)
			 ON CONFLICT DO NOTHING`,
			snippetID,
			tagID,
		); err != nil {
			return fmt.Errorf("attach tag %q: %w", name, err)
		}
	}

	return nil
}

func mapSnippetWriteError(err error, operation string) error {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		if strings.Contains(pgErr.ConstraintName, "slug") {
			return apperr.Conflict("Snippet slug already exists.")
		}
		return apperr.Conflict("Snippet already exists.")
	}
	return fmt.Errorf("%s: %w", operation, err)
}

func (r *PostgresRepository) Stats(ctx context.Context, viewerID *uuid.UUID) (Stats, error) {
	userID := uuid.Nil
	if viewerID != nil {
		userID = *viewerID
	}

	var stats Stats
	err := r.pool.QueryRow(
		ctx,
		`SELECT
		   (SELECT count(*)::int FROM snippets WHERE visibility = 'public'),
		   (SELECT count(DISTINCT language)::int FROM snippets WHERE visibility = 'public'),
		   (SELECT count(*)::int FROM snippets WHERE user_id = $1),
		   (SELECT count(*)::int FROM stars WHERE user_id = $1)`,
		userID,
	).Scan(&stats.PublicSnippets, &stats.Languages, &stats.MySnippets, &stats.Starred)
	if err != nil {
		return Stats{}, fmt.Errorf("snippet stats: %w", err)
	}
	return stats, nil
}

func (r *PostgresRepository) AuthorStats(ctx context.Context, username string) (AuthorStats, error) {
	var stats AuthorStats
	err := r.pool.QueryRow(
		ctx,
		`SELECT
		   count(*)::int,
		   COALESCE(sum((SELECT count(*) FROM stars star_count WHERE star_count.snippet_id = s.id)), 0)::int
		 FROM snippets s
		 JOIN users u ON u.id = s.user_id
		 WHERE u.username = $1 AND s.visibility = 'public'`,
		username,
	).Scan(&stats.Snippets, &stats.Stars)
	if err != nil {
		return AuthorStats{}, fmt.Errorf("author stats: %w", err)
	}
	return stats, nil
}
