package export

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/google/uuid"

	"github.com/ksqke/snippet-manager/internal/platform/apperr"
	"github.com/ksqke/snippet-manager/internal/snippet"
)

type File struct {
	Name        string
	Content     string
	ContentType string
}

type Service struct {
	snippets    *snippet.Service
	githubToken string
	githubURL   string
	client      *http.Client
}

func NewService(snippets *snippet.Service, githubToken, githubURL string) *Service {
	return &Service{
		snippets:    snippets,
		githubToken: githubToken,
		githubURL:   strings.TrimRight(githubURL, "/"),
		client:      &http.Client{Timeout: 15 * time.Second},
	}
}

func (s *Service) File(ctx context.Context, ref string, viewerID *uuid.UUID) (File, error) {
	item, err := s.snippets.Get(ctx, ref, viewerID)
	if err != nil {
		return File{}, err
	}

	extension, contentType := languageFormat(item.Language)
	return File{
		Name:        item.Slug + extension,
		Content:     item.Code,
		ContentType: contentType,
	}, nil
}

func (s *Service) Gist(ctx context.Context, ref string, viewerID *uuid.UUID) (string, error) {
	if viewerID == nil {
		return "", apperr.Unauthorized("Authentication is required to export to GitHub Gist.")
	}
	if s.githubToken == "" {
		return "", apperr.NotImplemented("GitHub Gist export is not configured on this server.")
	}

	item, err := s.snippets.Get(ctx, ref, viewerID)
	if err != nil {
		return "", err
	}
	if item.UserID != *viewerID {
		return "", apperr.Forbidden("You can only export your own snippets to GitHub Gist.")
	}

	extension, _ := languageFormat(item.Language)
	filename := item.Slug + extension

	payload := map[string]any{
		"description": item.Description,
		"public":      false,
		"files": map[string]any{
			filename: map[string]string{"content": item.Code},
		},
	}

	body, err := json.Marshal(payload)
	if err != nil {
		return "", apperr.Internal("Could not encode the Gist payload.")
	}

	request, err := http.NewRequestWithContext(ctx, http.MethodPost, s.githubURL+"/gists", bytes.NewReader(body))
	if err != nil {
		return "", apperr.Internal("Could not create the GitHub request.")
	}
	request.Header.Set("Authorization", "Bearer "+s.githubToken)
	request.Header.Set("Accept", "application/vnd.github+json")
	request.Header.Set("X-GitHub-Api-Version", "2022-11-28")
	request.Header.Set("User-Agent", "snip-snippet-manager")

	response, err := s.client.Do(request)
	if err != nil {
		return "", apperr.New(http.StatusBadGateway, "Bad Gateway", "GitHub Gist API is unavailable.")
	}
	defer response.Body.Close()

	if response.StatusCode < 200 || response.StatusCode >= 300 {
		_, _ = io.Copy(io.Discard, io.LimitReader(response.Body, 8<<10))
		return "", apperr.New(http.StatusBadGateway, "Bad Gateway", "GitHub rejected the Gist export request.")
	}

	var result struct {
		HTMLURL string `json:"html_url"`
	}
	if err := json.NewDecoder(io.LimitReader(response.Body, 1<<20)).Decode(&result); err != nil || result.HTMLURL == "" {
		return "", apperr.New(http.StatusBadGateway, "Bad Gateway", "GitHub returned an unexpected Gist response.")
	}

	return result.HTMLURL, nil
}

func languageFormat(language string) (string, string) {
	switch strings.ToLower(language) {
	case "typescript", "ts":
		return ".ts", "text/plain; charset=utf-8"
	case "javascript", "js":
		return ".js", "text/plain; charset=utf-8"
	case "go", "golang":
		return ".go", "text/plain; charset=utf-8"
	case "python", "py":
		return ".py", "text/plain; charset=utf-8"
	case "rust", "rs":
		return ".rs", "text/plain; charset=utf-8"
	case "sql":
		return ".sql", "text/plain; charset=utf-8"
	case "shell", "bash", "sh":
		return ".sh", "text/plain; charset=utf-8"
	case "json":
		return ".json", "application/json; charset=utf-8"
	case "yaml", "yml":
		return ".yaml", "text/yaml; charset=utf-8"
	case "html":
		return ".html", "text/html; charset=utf-8"
	case "css":
		return ".css", "text/css; charset=utf-8"
	case "markdown", "md":
		return ".md", "text/markdown; charset=utf-8"
	default:
		if language == "" {
			return ".txt", "text/plain; charset=utf-8"
		}
		return "." + sanitizeExtension(language), "text/plain; charset=utf-8"
	}
}

func sanitizeExtension(language string) string {
	var builder strings.Builder
	for _, r := range strings.ToLower(language) {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			builder.WriteRune(r)
		}
	}
	if builder.Len() == 0 {
		return "txt"
	}
	return builder.String()
}
