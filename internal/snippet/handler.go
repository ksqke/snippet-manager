package snippet

import (
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"

	"github.com/ksqke/snippet-manager/internal/auth"
	"github.com/ksqke/snippet-manager/internal/platform/apperr"
	"github.com/ksqke/snippet-manager/internal/platform/httpx"
)

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()
	limit, err := parseLimitParam(query.Get("limit"))
	if err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	result, err := h.service.List(r.Context(), ListInput{
		Query:    query.Get("q"),
		Language: query.Get("language"),
		Author:   query.Get("author"),
		Scope:    query.Get("scope"),
		Sort:     query.Get("sort"),
		Tags:     splitTags(query.Get("tags")),
		Cursor:   query.Get("cursor"),
		Limit:    limit,
		ViewerID: viewerID(r),
	})
	if err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	httpx.JSON(w, http.StatusOK, result)
}

func (h *Handler) Get(w http.ResponseWriter, r *http.Request) {
	snippet, err := h.service.Get(r.Context(), chi.URLParam(r, "id"), viewerID(r))
	if err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, snippet)
}

func (h *Handler) Create(w http.ResponseWriter, r *http.Request) {
	principal, ok := auth.PrincipalFrom(r.Context())
	if !ok {
		httpx.WriteProblem(w, r, apperr.Unauthorized("Authentication is required."))
		return
	}

	var input CreateInput
	if err := httpx.DecodeJSON(w, r, &input); err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	snippet, err := h.service.Create(r.Context(), principal.ID, input)
	if err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	w.Header().Set("Location", "/api/snippets/"+snippet.ID.String())
	httpx.JSON(w, http.StatusCreated, snippet)
}

func (h *Handler) Update(w http.ResponseWriter, r *http.Request) {
	principal, ok := auth.PrincipalFrom(r.Context())
	if !ok {
		httpx.WriteProblem(w, r, apperr.Unauthorized("Authentication is required."))
		return
	}

	id, err := parseID(chi.URLParam(r, "id"))
	if err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	var input UpdateInput
	if err := httpx.DecodeJSON(w, r, &input); err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	snippet, err := h.service.Update(r.Context(), id, principal.ID, input)
	if err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	httpx.JSON(w, http.StatusOK, snippet)
}

func (h *Handler) Delete(w http.ResponseWriter, r *http.Request) {
	principal, ok := auth.PrincipalFrom(r.Context())
	if !ok {
		httpx.WriteProblem(w, r, apperr.Unauthorized("Authentication is required."))
		return
	}

	id, err := parseID(chi.URLParam(r, "id"))
	if err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	if err := h.service.Delete(r.Context(), id, principal.ID); err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) Star(w http.ResponseWriter, r *http.Request) {
	principal, ok := auth.PrincipalFrom(r.Context())
	if !ok {
		httpx.WriteProblem(w, r, apperr.Unauthorized("Authentication is required."))
		return
	}

	id, err := parseID(chi.URLParam(r, "id"))
	if err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	result, err := h.service.ToggleStar(r.Context(), id, principal.ID)
	if err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	httpx.JSON(w, http.StatusOK, result)
}

func (h *Handler) Stats(w http.ResponseWriter, r *http.Request) {
	stats, err := h.service.Stats(r.Context(), viewerID(r))
	if err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, stats)
}

func (h *Handler) AuthorStats(w http.ResponseWriter, r *http.Request) {
	stats, err := h.service.AuthorStats(r.Context(), chi.URLParam(r, "username"))
	if err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, stats)
}

func (h *Handler) Tags(w http.ResponseWriter, r *http.Request) {
	limit, err := parseLimitParam(r.URL.Query().Get("limit"))
	if err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	tags, err := h.service.Tags(r.Context(), r.URL.Query().Get("q"), limit, viewerID(r))
	if err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	httpx.JSON(w, http.StatusOK, map[string]any{"tags": tags})
}

func viewerID(r *http.Request) *uuid.UUID {
	principal, ok := auth.PrincipalFrom(r.Context())
	if !ok {
		return nil
	}
	id := principal.ID
	return &id
}

func parseID(value string) (uuid.UUID, error) {
	id, err := uuid.Parse(strings.TrimSpace(value))
	if err != nil {
		return uuid.Nil, apperr.BadRequest("Invalid snippet id.")
	}
	return id, nil
}

func parseLimitParam(value string) (int, error) {
	if strings.TrimSpace(value) == "" {
		return 0, nil
	}
	limit, err := strconv.Atoi(value)
	if err != nil || limit < 0 || limit > 100 {
		return 0, apperr.Validation(map[string]string{"limit": "Limit must be between 0 and 100."})
	}
	return limit, nil
}

func splitTags(value string) []string {
	if strings.TrimSpace(value) == "" {
		return nil
	}
	parts := strings.Split(value, ",")
	tags := make([]string, 0, len(parts))
	for _, part := range parts {
		if tag := strings.TrimSpace(part); tag != "" {
			tags = append(tags, tag)
		}
	}
	return tags
}
