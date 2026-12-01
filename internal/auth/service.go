package auth

import (
	"context"
	"errors"
	"regexp"
	"strings"

	"github.com/google/uuid"

	"github.com/ksqke/snippet-manager/internal/platform/apperr"
)

var (
	emailPattern    = regexp.MustCompile(`^[^@\s]+@[^@\s]+\.[^@\s]+$`)
	usernamePattern = regexp.MustCompile(`^[a-z0-9_]{3,32}$`)
)

type Service struct {
	repo       Repository
	tokens     *TokenManager
	bcryptCost int
}

func NewService(repo Repository, tokens *TokenManager, bcryptCost int) *Service {
	return &Service{repo: repo, tokens: tokens, bcryptCost: bcryptCost}
}

func (s *Service) Register(ctx context.Context, input RegisterInput) (AuthResult, error) {
	email := strings.ToLower(strings.TrimSpace(input.Email))
	username := strings.ToLower(strings.TrimSpace(input.Username))
	fields := make(map[string]string)

	if !emailPattern.MatchString(email) {
		fields["email"] = "Enter a valid email address."
	}
	if !usernamePattern.MatchString(username) {
		fields["username"] = "Use 3–32 lowercase letters, numbers or underscores."
	}
	if len(input.Password) < 8 {
		fields["password"] = "Password must be at least 8 characters."
	} else if len(input.Password) > 72 {
		fields["password"] = "Password must be at most 72 bytes."
	}
	if len(fields) > 0 {
		return AuthResult{}, apperr.Validation(fields)
	}

	hash, err := hashPassword(input.Password, s.bcryptCost)
	if err != nil {
		return AuthResult{}, apperr.Internal("Could not hash the password.")
	}

	user := User{
		ID:           uuid.New(),
		Email:        email,
		PasswordHash: hash,
		Username:     username,
	}

	if err := s.repo.Create(ctx, &user); err != nil {
		return AuthResult{}, err
	}

	return s.issue(ctx, user)
}

func (s *Service) Login(ctx context.Context, input LoginInput) (AuthResult, error) {
	email := strings.ToLower(strings.TrimSpace(input.Email))
	if email == "" || input.Password == "" {
		return AuthResult{}, apperr.Unauthorized("Invalid email or password.")
	}

	user, err := s.repo.FindByEmail(ctx, email)
	if err != nil {
		if isNotFound(err) {
			return AuthResult{}, apperr.Unauthorized("Invalid email or password.")
		}
		return AuthResult{}, err
	}

	if !comparePassword(user.PasswordHash, input.Password) {
		return AuthResult{}, apperr.Unauthorized("Invalid email or password.")
	}

	return s.issue(ctx, user)
}

func (s *Service) Refresh(ctx context.Context, refreshToken string) (AuthResult, error) {
	if refreshToken == "" {
		return AuthResult{}, apperr.Unauthorized("Refresh token is missing.")
	}

	principal, err := s.tokens.ParseRefresh(refreshToken)
	if err != nil {
		return AuthResult{}, apperr.Unauthorized("Refresh token is invalid or expired.")
	}

	userID, err := s.repo.ConsumeRefreshToken(ctx, HashRefreshToken(refreshToken))
	if err != nil {
		if isNotFound(err) {
			return AuthResult{}, apperr.Unauthorized("Refresh token is invalid or expired.")
		}
		return AuthResult{}, err
	}
	if userID != principal.ID {
		return AuthResult{}, apperr.Unauthorized("Refresh token is invalid or expired.")
	}

	user, err := s.repo.FindByID(ctx, principal.ID)
	if err != nil {
		if isNotFound(err) {
			return AuthResult{}, apperr.Unauthorized("Refresh token is invalid or expired.")
		}
		return AuthResult{}, err
	}

	return s.issue(ctx, user)
}

func (s *Service) Logout(ctx context.Context, refreshToken string) {
	if refreshToken == "" {
		return
	}
	_, _ = s.repo.ConsumeRefreshToken(ctx, HashRefreshToken(refreshToken))
}

func (s *Service) AuthenticateAccessToken(raw string) (Principal, error) {
	principal, err := s.tokens.ParseAccess(raw)
	if err != nil {
		return Principal{}, apperr.Unauthorized("Access token is invalid or expired.")
	}
	return principal, nil
}

func (s *Service) issue(ctx context.Context, user User) (AuthResult, error) {
	pair, err := s.tokens.Issue(user)
	if err != nil {
		return AuthResult{}, apperr.Internal("Could not issue authentication tokens.")
	}

	if err := s.repo.StoreRefreshToken(ctx, user.ID, HashRefreshToken(pair.RefreshToken), pair.RefreshExpiresAt); err != nil {
		return AuthResult{}, err
	}

	return AuthResult{
		User:         user,
		AccessToken:  pair.AccessToken,
		TokenType:    "Bearer",
		ExpiresIn:    pair.AccessExpiresIn,
		RefreshToken: pair.RefreshToken,
	}, nil
}

func isNotFound(err error) bool {
	var apiErr *apperr.Error
	return errors.As(err, &apiErr) && apiErr.Status == 404
}
