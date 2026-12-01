package snippet

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/google/uuid"

	"github.com/ksqke/snippet-manager/internal/platform/apperr"
	"github.com/ksqke/snippet-manager/internal/search"
)

type fakeRepository struct {
	items   map[uuid.UUID]Snippet
	slugs   map[string]bool
	starred map[string]bool
}

func newFakeRepository() *fakeRepository {
	return &fakeRepository{
		items:   make(map[uuid.UUID]Snippet),
		slugs:   make(map[string]bool),
		starred: make(map[string]bool),
	}
}

func (r *fakeRepository) Create(_ context.Context, snippet *Snippet, tags []string) error {
	if r.slugs[snippet.Slug] {
		return apperr.Conflict("slug")
	}
	now := time.Now()
	snippet.CreatedAt = now
	snippet.UpdatedAt = now
	snippet.Tags = append([]string{}, tags...)
	snippet.Author = Author{ID: snippet.UserID, Username: "alexr"}
	r.items[snippet.ID] = *snippet
	r.slugs[snippet.Slug] = true
	return nil
}

func (r *fakeRepository) GetByID(_ context.Context, id uuid.UUID, viewerID *uuid.UUID) (Snippet, error) {
	item, exists := r.items[id]
	if !exists {
		return Snippet{}, apperr.NotFound("snippet")
	}
	item.Author = Author{ID: item.UserID, Username: "alexr"}
	if viewerID != nil {
		item.Starred = r.starred[id.String()+":"+viewerID.String()]
	}
	return item, nil
}

func (r *fakeRepository) GetByIDOrSlug(ctx context.Context, ref string, viewerID *uuid.UUID) (Snippet, error) {
	for _, item := range r.items {
		if item.Slug == ref {
			return r.GetByID(ctx, item.ID, viewerID)
		}
	}
	if id, err := uuid.Parse(ref); err == nil {
		return r.GetByID(ctx, id, viewerID)
	}
	return Snippet{}, apperr.NotFound("snippet")
}

func (r *fakeRepository) List(_ context.Context, _ search.Params) (ListResult, error) {
	return ListResult{Items: []Snippet{}}, nil
}

func (r *fakeRepository) Update(_ context.Context, snippet *Snippet, tags []string) error {
	if _, exists := r.items[snippet.ID]; !exists {
		return apperr.NotFound("snippet")
	}
	snippet.UpdatedAt = time.Now()
	snippet.Tags = append([]string{}, tags...)
	r.items[snippet.ID] = *snippet
	return nil
}

func (r *fakeRepository) Delete(_ context.Context, id uuid.UUID, userID uuid.UUID) error {
	item, exists := r.items[id]
	if !exists || item.UserID != userID {
		return apperr.NotFound("snippet")
	}
	delete(r.items, id)
	return nil
}

func (r *fakeRepository) ToggleStar(_ context.Context, snippetID uuid.UUID, userID uuid.UUID) (bool, int, error) {
	key := snippetID.String() + ":" + userID.String()
	r.starred[key] = !r.starred[key]
	count := 0
	for _, value := range r.starred {
		if value {
			count++
		}
	}
	return r.starred[key], count, nil
}

func (r *fakeRepository) SlugExists(_ context.Context, slug string) (bool, error) {
	return r.slugs[slug], nil
}

func (r *fakeRepository) ListTags(_ context.Context, _ string, _ int, _ *uuid.UUID) ([]Tag, error) {
	return []Tag{}, nil
}

func (r *fakeRepository) Stats(_ context.Context, _ *uuid.UUID) (Stats, error) {
	return Stats{}, nil
}

func (r *fakeRepository) AuthorStats(_ context.Context, _ string) (AuthorStats, error) {
	return AuthorStats{}, nil
}

func TestCreateNormalizesInputAndAvoidsSlugCollisions(t *testing.T) {
	repo := newFakeRepository()
	repo.slugs["use-debounced-value"] = true
	service := NewService(repo)
	owner := uuid.New()

	created, err := service.Create(context.Background(), owner, CreateInput{
		Title:       "  useDebouncedValue  ",
		Description: "  SSR-safe hook.  ",
		Code:        "export const x = 1\n",
		Language:    "TypeScript",
		Tags:        []string{"#React", "react", "Hooks"},
	})
	if err != nil {
		t.Fatalf("create: %v", err)
	}

	if created.Slug != "use-debounced-value-2" {
		t.Fatalf("slug = %q, want use-debounced-value-2", created.Slug)
	}
	if created.Title != "useDebouncedValue" {
		t.Fatalf("title = %q", created.Title)
	}
	if created.Description != "SSR-safe hook." {
		t.Fatalf("description = %q", created.Description)
	}
	if created.Language != "typescript" {
		t.Fatalf("language = %q", created.Language)
	}
	if created.Visibility != "private" {
		t.Fatalf("visibility = %q, default should be private", created.Visibility)
	}
	if len(created.Tags) != 2 || created.Tags[0] != "react" || created.Tags[1] != "hooks" {
		t.Fatalf("tags = %#v", created.Tags)
	}
	if created.Author.Username != "alexr" {
		t.Fatalf("author = %#v", created.Author)
	}
}

func TestCreateValidation(t *testing.T) {
	service := NewService(newFakeRepository())

	_, err := service.Create(context.Background(), uuid.New(), CreateInput{
		Title:    "",
		Code:     "",
		Language: "not a language!",
	})
	var apiErr *apperr.Error
	if !errors.As(err, &apiErr) || apiErr.Status != 422 {
		t.Fatalf("expected 422, got %v", err)
	}
	for _, field := range []string{"title", "code", "language"} {
		if _, ok := apiErr.Fields[field]; !ok {
			t.Fatalf("missing field %q in %#v", field, apiErr.Fields)
		}
	}
}

func TestPrivateSnippetVisibility(t *testing.T) {
	service := NewService(newFakeRepository())
	owner := uuid.New()
	other := uuid.New()

	created, err := service.Create(context.Background(), owner, CreateInput{
		Title:    "Private note",
		Code:     "secret",
		Language: "shell",
	})
	if err != nil {
		t.Fatalf("create: %v", err)
	}

	if _, err := service.Get(context.Background(), created.ID.String(), nil); statusOf(err) != 404 {
		t.Fatalf("anonymous read must be 404, got %v", err)
	}
	if _, err := service.Get(context.Background(), created.ID.String(), &other); statusOf(err) != 404 {
		t.Fatalf("foreign read must be 404, got %v", err)
	}
	if _, err := service.Get(context.Background(), created.ID.String(), &owner); err != nil {
		t.Fatalf("owner read failed: %v", err)
	}
}

func TestUpdateAndDeleteRequireOwnership(t *testing.T) {
	service := NewService(newFakeRepository())
	owner := uuid.New()
	other := uuid.New()

	created, err := service.Create(context.Background(), owner, CreateInput{
		Title:    "Original",
		Code:     "code",
		Language: "go",
	})
	if err != nil {
		t.Fatalf("create: %v", err)
	}

	newTitle := "Changed"
	if _, err := service.Update(context.Background(), created.ID, other, UpdateInput{Title: &newTitle}); statusOf(err) != 403 {
		t.Fatalf("foreign update must be 403, got %v", err)
	}

	updated, err := service.Update(context.Background(), created.ID, owner, UpdateInput{Title: &newTitle})
	if err != nil {
		t.Fatalf("owner update: %v", err)
	}
	if updated.Title != "Changed" {
		t.Fatalf("title = %q", updated.Title)
	}

	if err := service.Delete(context.Background(), created.ID, other); statusOf(err) != 403 {
		t.Fatalf("foreign delete must be 403, got %v", err)
	}
	if err := service.Delete(context.Background(), created.ID, owner); err != nil {
		t.Fatalf("owner delete: %v", err)
	}
}

func TestListRequiresViewerForPersonalScope(t *testing.T) {
	service := NewService(newFakeRepository())

	if _, err := service.List(context.Background(), ListInput{Scope: "mine"}); statusOf(err) != 401 {
		t.Fatalf("expected 401 for mine scope, got %v", err)
	}
	if _, err := service.List(context.Background(), ListInput{Scope: "starred"}); statusOf(err) != 401 {
		t.Fatalf("expected 401 for starred scope, got %v", err)
	}
}

func statusOf(err error) int {
	var apiErr *apperr.Error
	if errors.As(err, &apiErr) {
		return apiErr.Status
	}
	return 0
}
