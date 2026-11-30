package share

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/ksqke/snippet-manager/internal/platform/apperr"
)

type PostgresRepository struct {
	pool *pgxpool.Pool
}

func NewPostgresRepository(pool *pgxpool.Pool) *PostgresRepository {
	return &PostgresRepository{pool: pool}
}

func (r *PostgresRepository) Create(ctx context.Context, link Link) error {
	err := r.pool.QueryRow(
		ctx,
		`INSERT INTO share_links (id, snippet_id, token, expires_at)
		 VALUES ($1, $2, $3, $4)
		 RETURNING id`,
		link.ID,
		link.SnippetID,
		link.Token,
		link.ExpiresAt,
	).Scan(&link.ID)
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" && strings.Contains(pgErr.ConstraintName, "token") {
			return apperr.Conflict("Share token already exists.")
		}
		return fmt.Errorf("insert share link: %w", err)
	}
	return nil
}

func (r *PostgresRepository) FindByToken(ctx context.Context, token string) (Link, error) {
	var link Link
	err := r.pool.QueryRow(
		ctx,
		`SELECT id, snippet_id, token, expires_at
		 FROM share_links
		 WHERE token = $1 AND expires_at > now()`,
		token,
	).Scan(&link.ID, &link.SnippetID, &link.Token, &link.ExpiresAt)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Link{}, apperr.NotFound("Share link not found or expired.")
		}
		return Link{}, fmt.Errorf("find share link: %w", err)
	}
	return link, nil
}
