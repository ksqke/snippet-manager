package export

import (
	"fmt"
	"net/http"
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

func (h *Handler) Export(w http.ResponseWriter, r *http.Request) {
	ref := strings.TrimSpace(chi.URLParam(r, "id"))
	if ref == "" {
		httpx.WriteProblem(w, r, apperr.BadRequest("Snippet id is required."))
		return
	}
	if _, err := uuid.Parse(ref); err != nil {
		httpx.WriteProblem(w, r, apperr.BadRequest("Invalid snippet id."))
		return
	}

	format := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("format")))
	if format == "" {
		format = "file"
	}

	viewerID := viewer(r)
	switch format {
	case "file":
		file, err := h.service.File(r.Context(), ref, viewerID)
		if err != nil {
			httpx.WriteProblem(w, r, err)
			return
		}

		w.Header().Set("Content-Type", file.ContentType)
		w.Header().Set("Content-Disposition", fmt.Sprintf(`attachment; filename="%s"`, file.Name))
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(file.Content))
	case "gist":
		url, err := h.service.Gist(r.Context(), ref, viewerID)
		if err != nil {
			httpx.WriteProblem(w, r, err)
			return
		}
		httpx.JSON(w, http.StatusOK, map[string]string{"url": url})
	default:
		httpx.WriteProblem(w, r, apperr.Validation(map[string]string{
			"format": "Format must be file or gist.",
		}))
	}
}

func viewer(r *http.Request) *uuid.UUID {
	principal, ok := auth.PrincipalFrom(r.Context())
	if !ok {
		return nil
	}
	id := principal.ID
	return &id
}
