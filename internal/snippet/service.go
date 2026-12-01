package snippet

import (
	"context"
	"errors"
	"fmt"
	"regexp"
	"strings"
	"unicode"

	"github.com/google/uuid"

	"github.com/ksqke/snippet-manager/internal/platform/apperr"
	"github.com/ksqke/snippet-manager/internal/search"
)

const (
	maxTitleLength       = 160
	maxDescriptionLength = 4000
	maxCodeSize          = 256 * 1024
	maxTags              = 10
	maxTagLength         = 32
)

var (
	languagePattern = regexp.MustCompile(`^[a-z0-9+#._-]{1,32}$`)
	tagPattern      = regexp.MustCompile(`^[a-z0-9+#._-]{1,32}$`)
)

type Service struct {
	repo Repository
}

func NewService(repo Repository) *Service {
	return &Service{repo: repo}
}

func (s *Service) List(ctx context.Context, input ListInput) (ListResult, error) {
	scope, err := search.ParseScope(input.Scope)
	if err != nil {
		return ListResult{}, apperr.Validation(map[string]string{"scope": err.Error()})
	}
	sort, err := search.ParseSort(input.Sort)
	if err != nil {
		return ListResult{}, apperr.Validation(map[string]string{"sort": err.Error()})
	}

	if (scope == search.ScopeMine || scope == search.ScopeStarred) && input.ViewerID == nil {
		return ListResult{}, apperr.Unauthorized("Authentication is required for this scope.")
	}

	tags, err := normalizeTags(input.Tags)
	if err != nil {
		return ListResult{}, err
	}

	cursor, err := search.DecodeCursor(input.Cursor)
	if err != nil {
		return ListResult{}, apperr.Validation(map[string]string{"cursor": "Cursor is malformed."})
	}

	limit := input.Limit
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	params := search.Params{
		Query:    strings.TrimSpace(input.Query),
		Language: strings.ToLower(strings.TrimSpace(input.Language)),
		Tags:     tags,
		Author:   strings.ToLower(strings.TrimSpace(input.Author)),
		Scope:    scope,
		Sort:     sort,
		ViewerID: input.ViewerID,
		Cursor:   cursor,
		Limit:    limit,
	}

	return s.repo.List(ctx, params)
}

func (s *Service) Get(ctx context.Context, ref string, viewerID *uuid.UUID) (Snippet, error) {
	ref = strings.TrimSpace(ref)
	if ref == "" {
		return Snippet{}, apperr.BadRequest("Snippet reference is required.")
	}

	snippet, err := s.repo.GetByIDOrSlug(ctx, ref, viewerID)
	if err != nil {
		return Snippet{}, err
	}

	if snippet.Visibility == "private" && (viewerID == nil || *viewerID != snippet.UserID) {
		return Snippet{}, apperr.NotFound("Snippet not found.")
	}

	return snippet, nil
}

func (s *Service) Create(ctx context.Context, viewerID uuid.UUID, input CreateInput) (Snippet, error) {
	normalized, err := normalizeCreate(input)
	if err != nil {
		return Snippet{}, err
	}

	baseSlug := slugify(normalized.Title)
	for attempt := 0; attempt < 5; attempt++ {
		slug := baseSlug
		if attempt > 0 {
			slug = fmt.Sprintf("%s-%d", baseSlug, attempt+1)
		}

		exists, err := s.repo.SlugExists(ctx, slug)
		if err != nil {
			return Snippet{}, err
		}
		if exists {
			continue
		}

		snippet := Snippet{
			ID:          uuid.New(),
			UserID:      viewerID,
			Title:       normalized.Title,
			Description: normalized.Description,
			Code:        normalized.Code,
			Language:    normalized.Language,
			Visibility:  normalized.Visibility,
			Slug:        slug,
			Tags:        normalized.Tags,
		}

		if err := s.repo.Create(ctx, &snippet, normalized.Tags); err != nil {
			var apiErr *apperr.Error
			if asAPIError(err, &apiErr) && apiErr.Status == 409 {
				continue
			}
			return Snippet{}, err
		}

		return s.repo.GetByID(ctx, snippet.ID, &viewerID)
	}

	return Snippet{}, apperr.Conflict("Could not allocate a unique slug for this snippet.")
}

func (s *Service) Update(ctx context.Context, id uuid.UUID, viewerID uuid.UUID, input UpdateInput) (Snippet, error) {
	current, err := s.repo.GetByID(ctx, id, &viewerID)
	if err != nil {
		return Snippet{}, err
	}
	if current.UserID != viewerID {
		return Snippet{}, apperr.Forbidden("You can only edit your own snippets.")
	}

	merged := CreateInput{
		Title:       current.Title,
		Description: current.Description,
		Code:        current.Code,
		Language:    current.Language,
		Visibility:  current.Visibility,
		Tags:        current.Tags,
	}

	if input.Title != nil {
		merged.Title = *input.Title
	}
	if input.Description != nil {
		merged.Description = *input.Description
	}
	if input.Code != nil {
		merged.Code = *input.Code
	}
	if input.Language != nil {
		merged.Language = *input.Language
	}
	if input.Visibility != nil {
		merged.Visibility = *input.Visibility
	}
	if input.Tags != nil {
		merged.Tags = *input.Tags
	}

	normalized, err := normalizeCreate(merged)
	if err != nil {
		return Snippet{}, err
	}

	current.Title = normalized.Title
	current.Description = normalized.Description
	current.Code = normalized.Code
	current.Language = normalized.Language
	current.Visibility = normalized.Visibility
	current.Tags = normalized.Tags

	if err := s.repo.Update(ctx, &current, normalized.Tags); err != nil {
		return Snippet{}, err
	}

	return s.repo.GetByID(ctx, id, &viewerID)
}

func (s *Service) Delete(ctx context.Context, id uuid.UUID, viewerID uuid.UUID) error {
	current, err := s.repo.GetByID(ctx, id, &viewerID)
	if err != nil {
		return err
	}
	if current.UserID != viewerID {
		return apperr.Forbidden("You can only delete your own snippets.")
	}
	return s.repo.Delete(ctx, id, viewerID)
}

func (s *Service) ToggleStar(ctx context.Context, id uuid.UUID, viewerID uuid.UUID) (StarResult, error) {
	current, err := s.repo.GetByID(ctx, id, &viewerID)
	if err != nil {
		return StarResult{}, err
	}
	if current.Visibility == "private" && current.UserID != viewerID {
		return StarResult{}, apperr.NotFound("Snippet not found.")
	}

	starred, stars, err := s.repo.ToggleStar(ctx, id, viewerID)
	if err != nil {
		return StarResult{}, err
	}

	return StarResult{Starred: starred, Stars: stars}, nil
}

func (s *Service) Stats(ctx context.Context, viewerID *uuid.UUID) (Stats, error) {
	return s.repo.Stats(ctx, viewerID)
}

func (s *Service) AuthorStats(ctx context.Context, username string) (AuthorStats, error) {
	username = strings.ToLower(strings.TrimSpace(username))
	if username == "" {
		return AuthorStats{}, apperr.BadRequest("Username is required.")
	}
	return s.repo.AuthorStats(ctx, username)
}

func (s *Service) Tags(ctx context.Context, query string, limit int, viewerID *uuid.UUID) ([]Tag, error) {
	if limit <= 0 {
		limit = 20
	}
	if limit > 50 {
		limit = 50
	}
	return s.repo.ListTags(ctx, strings.ToLower(strings.TrimSpace(query)), limit, viewerID)
}

func normalizeCreate(input CreateInput) (CreateInput, error) {
	fields := make(map[string]string)

	title := strings.TrimSpace(input.Title)
	description := strings.TrimSpace(input.Description)
	code := input.Code
	language := strings.ToLower(strings.TrimSpace(input.Language))
	visibility := strings.ToLower(strings.TrimSpace(input.Visibility))
	if visibility == "" {
		visibility = "private"
	}

	if len(title) == 0 {
		fields["title"] = "Title is required."
	} else if len([]rune(title)) > maxTitleLength {
		fields["title"] = fmt.Sprintf("Title must be at most %d characters.", maxTitleLength)
	}

	if len([]rune(description)) > maxDescriptionLength {
		fields["description"] = fmt.Sprintf("Description must be at most %d characters.", maxDescriptionLength)
	}

	if len(code) == 0 {
		fields["code"] = "Code is required."
	} else if len(code) > maxCodeSize {
		fields["code"] = fmt.Sprintf("Code must be at most %d bytes.", maxCodeSize)
	}

	if !languagePattern.MatchString(language) {
		fields["language"] = "Language must be an ISO-style identifier such as go, ts or py."
	}

	if visibility != "public" && visibility != "private" {
		fields["visibility"] = "Visibility must be public or private."
	}

	tags, err := normalizeTags(input.Tags)
	if err != nil {
		var apiErr *apperr.Error
		if asAPIError(err, &apiErr) {
			for key, value := range apiErr.Fields {
				fields[key] = value
			}
		}
	}

	if len(fields) > 0 {
		return CreateInput{}, apperr.Validation(fields)
	}

	return CreateInput{
		Title:       title,
		Description: description,
		Code:        code,
		Language:    language,
		Visibility:  visibility,
		Tags:        tags,
	}, nil
}

func normalizeTags(raw []string) ([]string, error) {
	if len(raw) > maxTags {
		return nil, apperr.Validation(map[string]string{
			"tags": fmt.Sprintf("Use at most %d tags.", maxTags),
		})
	}

	seen := make(map[string]struct{}, len(raw))
	tags := make([]string, 0, len(raw))
	for _, value := range raw {
		tag := strings.ToLower(strings.TrimSpace(value))
		tag = strings.TrimPrefix(tag, "#")
		if tag == "" {
			continue
		}
		if !tagPattern.MatchString(tag) {
			return nil, apperr.Validation(map[string]string{
				"tags": fmt.Sprintf("Tag %q is invalid. Use letters, numbers and + # . _ - (max %d chars).", value, maxTagLength),
			})
		}
		if _, exists := seen[tag]; exists {
			continue
		}
		seen[tag] = struct{}{}
		tags = append(tags, tag)
	}

	return tags, nil
}

func slugify(value string) string {
	input := strings.TrimSpace(value)
	var builder strings.Builder
	builder.Grow(len(input))
	lastDash := false
	previousWasLowerOrDigit := false

	for index, r := range input {
		if unicode.IsUpper(r) && index > 0 && previousWasLowerOrDigit && !lastDash {
			builder.WriteByte('-')
			lastDash = true
		}

		switch {
		case unicode.IsLetter(r) || unicode.IsDigit(r):
			builder.WriteRune(unicode.ToLower(r))
			lastDash = false
			previousWasLowerOrDigit = unicode.IsLower(r) || unicode.IsDigit(r)
		default:
			if !lastDash {
				builder.WriteByte('-')
				lastDash = true
			}
			previousWasLowerOrDigit = false
		}
	}

	slug := strings.Trim(builder.String(), "-")
	runes := []rune(slug)
	if len(runes) > 60 {
		slug = strings.Trim(string(runes[:60]), "-")
	}
	if slug == "" {
		slug = "snippet"
	}
	return slug
}

func asAPIError(err error, target **apperr.Error) bool {
	return errors.As(err, target)
}
