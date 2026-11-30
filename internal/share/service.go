package share

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"

	"github.com/ksqke/snippet-manager/internal/platform/apperr"
	"github.com/ksqke/snippet-manager/internal/snippet"
)

type Link struct {
	ID        uuid.UUID
	SnippetID uuid.UUID
	Token     string
	ExpiresAt time.Time
}

type CreatedLink struct {
	URL       string    `json:"url"`
	Token     string    `json:"token"`
	ExpiresAt time.Time `json:"expires_at"`
}

type Resolved struct {
	Snippet   snippet.Snippet `json:"snippet"`
	ExpiresAt time.Time       `json:"expires_at"`
}

type Repository interface {
	Create(ctx context.Context, link Link) error
	FindByToken(ctx context.Context, token string) (Link, error)
}

type SnippetReader interface {
	GetByID(ctx context.Context, id uuid.UUID, viewerID *uuid.UUID) (snippet.Snippet, error)
}

type Service struct {
	links         Repository
	snippets      SnippetReader
	defaultTTL    time.Duration
	publicBaseURL string
}

func NewService(links Repository, snippets SnippetReader, defaultTTL time.Duration, publicBaseURL string) *Service {
	return &Service{
		links:         links,
		snippets:      snippets,
		defaultTTL:    defaultTTL,
		publicBaseURL: strings.TrimRight(publicBaseURL, "/"),
	}
}

func (s *Service) Create(ctx context.Context, snippetID, ownerID uuid.UUID, ttl time.Duration) (CreatedLink, error) {
	item, err := s.snippets.GetByID(ctx, snippetID, &ownerID)
	if err != nil {
		return CreatedLink{}, err
	}
	if item.UserID != ownerID {
		return CreatedLink{}, apperr.Forbidden("You can only share your own snippets.")
	}

	if ttl <= 0 {
		ttl = s.defaultTTL
	}
	if ttl < time.Hour {
		ttl = time.Hour
	}
	if ttl > 30*24*time.Hour {
		ttl = 30 * 24 * time.Hour
	}

	expiresAt := time.Now().Add(ttl)
	for attempt := 0; attempt < 3; attempt++ {
		token, err := newToken()
		if err != nil {
			return CreatedLink{}, apperr.Internal("Could not generate a share token.")
		}

		link := Link{
			ID:        uuid.New(),
			SnippetID: snippetID,
			Token:     token,
			ExpiresAt: expiresAt,
		}

		if err := s.links.Create(ctx, link); err != nil {
			var apiErr *apperr.Error
			if errors.As(err, &apiErr) && apiErr.Status == 409 {
				continue
			}
			return CreatedLink{}, err
		}

		return CreatedLink{
			URL:       s.publicBaseURL + "/share/" + token,
			Token:     token,
			ExpiresAt: expiresAt,
		}, nil
	}

	return CreatedLink{}, apperr.Internal("Could not allocate a unique share token.")
}

func (s *Service) Resolve(ctx context.Context, token string) (Resolved, error) {
	token = strings.TrimSpace(token)
	if token == "" {
		return Resolved{}, apperr.NotFound("Share link not found.")
	}

	link, err := s.links.FindByToken(ctx, token)
	if err != nil {
		return Resolved{}, err
	}

	item, err := s.snippets.GetByID(ctx, link.SnippetID, nil)
	if err != nil {
		return Resolved{}, err
	}

	return Resolved{Snippet: item, ExpiresAt: link.ExpiresAt}, nil
}

func newToken() (string, error) {
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return "", fmt.Errorf("read random bytes: %w", err)
	}
	return base64.RawURLEncoding.EncodeToString(buf), nil
}
