package snippet

import (
	"context"
	"time"

	"github.com/google/uuid"

	"github.com/ksqke/snippet-manager/internal/search"
)

type Author struct {
	ID       uuid.UUID `json:"id"`
	Username string    `json:"username"`
}

type Snippet struct {
	ID          uuid.UUID `json:"id"`
	UserID      uuid.UUID `json:"-"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	Code        string    `json:"code"`
	Language    string    `json:"language"`
	Visibility  string    `json:"visibility"`
	Slug        string    `json:"slug"`
	Tags        []string  `json:"tags"`
	Author      Author    `json:"author"`
	Stars       int       `json:"stars"`
	Starred     bool      `json:"starred"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type Tag struct {
	Name  string `json:"name"`
	Count int    `json:"count"`
}

type CreateInput struct {
	Title       string   `json:"title"`
	Description string   `json:"description"`
	Code        string   `json:"code"`
	Language    string   `json:"language"`
	Visibility  string   `json:"visibility"`
	Tags        []string `json:"tags"`
}

type UpdateInput struct {
	Title       *string   `json:"title"`
	Description *string   `json:"description"`
	Code        *string   `json:"code"`
	Language    *string   `json:"language"`
	Visibility  *string   `json:"visibility"`
	Tags        *[]string `json:"tags"`
}

type ListInput struct {
	Query    string
	Language string
	Author   string
	Scope    string
	Sort     string
	Tags     []string
	Cursor   string
	Limit    int
	ViewerID *uuid.UUID
}

type ListResult struct {
	Items      []Snippet `json:"items"`
	NextCursor *string   `json:"next_cursor"`
	Total      int       `json:"total"`
}

type StarResult struct {
	Starred bool `json:"starred"`
	Stars   int  `json:"stars"`
}

type Stats struct {
	PublicSnippets int `json:"public_snippets"`
	Languages      int `json:"languages"`
	MySnippets     int `json:"my_snippets"`
	Starred        int `json:"starred"`
}

type AuthorStats struct {
	Snippets int `json:"snippets"`
	Stars    int `json:"stars"`
}

type Repository interface {
	Create(ctx context.Context, snippet *Snippet, tags []string) error
	GetByID(ctx context.Context, id uuid.UUID, viewerID *uuid.UUID) (Snippet, error)
	GetByIDOrSlug(ctx context.Context, ref string, viewerID *uuid.UUID) (Snippet, error)
	List(ctx context.Context, params search.Params) (ListResult, error)
	Update(ctx context.Context, snippet *Snippet, tags []string) error
	Delete(ctx context.Context, id uuid.UUID, userID uuid.UUID) error
	ToggleStar(ctx context.Context, snippetID uuid.UUID, userID uuid.UUID) (bool, int, error)
	SlugExists(ctx context.Context, slug string) (bool, error)
	ListTags(ctx context.Context, query string, limit int, viewerID *uuid.UUID) ([]Tag, error)
	Stats(ctx context.Context, viewerID *uuid.UUID) (Stats, error)
	AuthorStats(ctx context.Context, username string) (AuthorStats, error)
}
