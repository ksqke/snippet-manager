package auth

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"

	"github.com/ksqke/snippet-manager/internal/platform/apperr"
)

type refreshEntry struct {
	userID    uuid.UUID
	expiresAt time.Time
}

type memoryRepository struct {
	users   map[uuid.UUID]User
	byEmail map[string]uuid.UUID
	byName  map[string]uuid.UUID
	refresh map[string]refreshEntry
}

func newMemoryRepository() *memoryRepository {
	return &memoryRepository{
		users:   make(map[uuid.UUID]User),
		byEmail: make(map[string]uuid.UUID),
		byName:  make(map[string]uuid.UUID),
		refresh: make(map[string]refreshEntry),
	}
}

func (r *memoryRepository) Create(_ context.Context, user *User) error {
	if _, exists := r.byEmail[user.Email]; exists {
		return apperr.Conflict("email")
	}
	if _, exists := r.byName[user.Username]; exists {
		return apperr.Conflict("username")
	}
	if user.CreatedAt.IsZero() {
		user.CreatedAt = time.Now()
	}
	r.users[user.ID] = *user
	r.byEmail[user.Email] = user.ID
	r.byName[user.Username] = user.ID
	return nil
}

func (r *memoryRepository) FindByEmail(_ context.Context, email string) (User, error) {
	id, exists := r.byEmail[strings.ToLower(email)]
	if !exists {
		return User{}, apperr.NotFound("user")
	}
	return r.users[id], nil
}

func (r *memoryRepository) FindByID(_ context.Context, id uuid.UUID) (User, error) {
	user, exists := r.users[id]
	if !exists {
		return User{}, apperr.NotFound("user")
	}
	return user, nil
}

func (r *memoryRepository) StoreRefreshToken(_ context.Context, userID uuid.UUID, tokenHash string, expiresAt time.Time) error {
	r.refresh[tokenHash] = refreshEntry{userID: userID, expiresAt: expiresAt}
	return nil
}

func (r *memoryRepository) ConsumeRefreshToken(_ context.Context, tokenHash string) (uuid.UUID, error) {
	entry, exists := r.refresh[tokenHash]
	if !exists || time.Now().After(entry.expiresAt) {
		return uuid.Nil, apperr.NotFound("refresh")
	}
	delete(r.refresh, tokenHash)
	return entry.userID, nil
}

func newTestService() (*Service, *memoryRepository) {
	repo := newMemoryRepository()
	tokens := NewTokenManager("test-access-secret", "test-refresh-secret", 15*time.Minute, time.Hour, "test-issuer")
	return NewService(repo, tokens, 4), repo
}

func TestRegisterLoginAndRefreshRotation(t *testing.T) {
	service, _ := newTestService()
	ctx := context.Background()

	registered, err := service.Register(ctx, RegisterInput{
		Email:    "Alex@Example.com",
		Username: "AlexR",
		Password: "correct-horse-battery",
	})
	if err != nil {
		t.Fatalf("register: %v", err)
	}
	if registered.User.Email != "alex@example.com" {
		t.Fatalf("email was not normalized: %q", registered.User.Email)
	}
	if registered.User.Username != "alexr" {
		t.Fatalf("username was not normalized: %q", registered.User.Username)
	}
	if registered.User.CreatedAt.IsZero() {
		t.Fatal("created_at should be set")
	}
	if registered.AccessToken == "" || registered.RefreshToken == "" {
		t.Fatal("expected an access and refresh token")
	}

	principal, err := service.AuthenticateAccessToken(registered.AccessToken)
	if err != nil {
		t.Fatalf("parse access token: %v", err)
	}
	if principal.ID != registered.User.ID {
		t.Fatalf("principal id = %s, want %s", principal.ID, registered.User.ID)
	}

	if _, err := service.AuthenticateAccessToken(registered.RefreshToken); statusOf(err) != 401 {
		t.Fatalf("refresh token must not work as an access token, got %v", err)
	}

	refreshed, err := service.Refresh(ctx, registered.RefreshToken)
	if err != nil {
		t.Fatalf("refresh: %v", err)
	}
	if refreshed.AccessToken == "" || refreshed.RefreshToken == "" {
		t.Fatal("expected rotated tokens")
	}
	if refreshed.RefreshToken == registered.RefreshToken {
		t.Fatal("refresh token must rotate")
	}

	if _, err := service.Refresh(ctx, registered.RefreshToken); statusOf(err) != 401 {
		t.Fatalf("old refresh token must be rejected after rotation, got %v", err)
	}

	loggedIn, err := service.Login(ctx, LoginInput{
		Email:    "ALEX@example.com",
		Password: "correct-horse-battery",
	})
	if err != nil {
		t.Fatalf("login: %v", err)
	}
	if loggedIn.User.ID != registered.User.ID {
		t.Fatal("login returned a different user")
	}

	if _, err := service.Login(ctx, LoginInput{
		Email:    "alex@example.com",
		Password: "wrong-password",
	}); statusOf(err) != 401 {
		t.Fatalf("wrong password must be 401, got %v", err)
	}
}

func TestRegisterValidationAndConflicts(t *testing.T) {
	service, _ := newTestService()
	ctx := context.Background()

	_, err := service.Register(ctx, RegisterInput{
		Email:    "not-an-email",
		Username: "x",
		Password: "short",
	})
	var apiErr *apperr.Error
	if !errors.As(err, &apiErr) || apiErr.Status != 422 {
		t.Fatalf("expected validation error, got %v", err)
	}
	for _, field := range []string{"email", "username", "password"} {
		if _, ok := apiErr.Fields[field]; !ok {
			t.Fatalf("missing validation field %q: %#v", field, apiErr.Fields)
		}
	}

	input := RegisterInput{
		Email:    "alex@example.com",
		Username: "alexr",
		Password: "correct-horse-battery",
	}
	if _, err := service.Register(ctx, input); err != nil {
		t.Fatalf("first register: %v", err)
	}

	if _, err := service.Register(ctx, RegisterInput{
		Email:    "ALEX@example.com",
		Username: "other",
		Password: "correct-horse-battery",
	}); statusOf(err) != 409 {
		t.Fatalf("duplicate email must be 409, got %v", err)
	}

	if _, err := service.Register(ctx, RegisterInput{
		Email:    "other@example.com",
		Username: "AlexR",
		Password: "correct-horse-battery",
	}); statusOf(err) != 409 {
		t.Fatalf("duplicate username must be 409, got %v", err)
	}
}

func statusOf(err error) int {
	var apiErr *apperr.Error
	if errors.As(err, &apiErr) {
		return apiErr.Status
	}
	return 0
}

func TestLogoutConsumesRefreshToken(t *testing.T) {
	service, _ := newTestService()
	ctx := context.Background()

	result, err := service.Register(ctx, RegisterInput{
		Email:    "logout@example.com",
		Username: "logout_user",
		Password: "correct-horse-battery",
	})
	if err != nil {
		t.Fatalf("register: %v", err)
	}

	service.Logout(ctx, result.RefreshToken)

	if _, err := service.Refresh(ctx, result.RefreshToken); statusOf(err) != 401 {
		t.Fatalf("refresh after logout must be 401, got %v", err)
	}
}
