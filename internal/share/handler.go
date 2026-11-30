package share

import (
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"

	"github.com/ksqke/snippet-manager/internal/auth"
	"github.com/ksqke/snippet-manager/internal/platform/apperr"
	"github.com/ksqke/snippet-manager/internal/platform/httpx"
)

type Handler struct {
	service *Service
}

type createRequest struct {
	ExpiresInHours *int `json:"expires_in_hours"`
}

func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) Create(w http.ResponseWriter, r *http.Request) {
	principal, ok := auth.PrincipalFrom(r.Context())
	if !ok {
		httpx.WriteProblem(w, r, apperr.Unauthorized("Authentication is required."))
		return
	}

	snippetID, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		httpx.WriteProblem(w, r, apperr.BadRequest("Invalid snippet id."))
		return
	}

	ttl := time.Duration(0)
	if r.ContentLength != 0 {
		var request createRequest
		if err := httpx.DecodeJSON(w, r, &request); err != nil {
			httpx.WriteProblem(w, r, err)
			return
		}
		if request.ExpiresInHours != nil {
			hours := *request.ExpiresInHours
			if hours < 1 || hours > 720 {
				httpx.WriteProblem(w, r, apperr.Validation(map[string]string{
					"expires_in_hours": "Expiration must be between 1 and 720 hours.",
				}))
				return
			}
			ttl = time.Duration(hours) * time.Hour
		}
	}

	result, err := h.service.Create(r.Context(), snippetID, principal.ID, ttl)
	if err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	httpx.JSON(w, http.StatusCreated, result)
}

func (h *Handler) Get(w http.ResponseWriter, r *http.Request) {
	result, err := h.service.Resolve(r.Context(), chi.URLParam(r, "token"))
	if err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	httpx.JSON(w, http.StatusOK, result)
}
