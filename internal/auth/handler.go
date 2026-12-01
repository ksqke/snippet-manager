package auth

import (
	"net/http"
	"time"

	"github.com/ksqke/snippet-manager/internal/platform/apperr"
	"github.com/ksqke/snippet-manager/internal/platform/httpx"
)

const RefreshCookieName = "snip_refresh"

type Handler struct {
	service      *Service
	cookieSecure bool
	cookieDomain string
	refreshTTL   time.Duration
}

func NewHandler(service *Service, cookieSecure bool, cookieDomain string, refreshTTL time.Duration) *Handler {
	return &Handler{
		service:      service,
		cookieSecure: cookieSecure,
		cookieDomain: cookieDomain,
		refreshTTL:   refreshTTL,
	}
}

func (h *Handler) Register(w http.ResponseWriter, r *http.Request) {
	var input RegisterInput
	if err := httpx.DecodeJSON(w, r, &input); err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	result, err := h.service.Register(r.Context(), input)
	if err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	h.setRefreshCookie(w, result.RefreshToken)
	httpx.JSON(w, http.StatusCreated, result)
}

func (h *Handler) Login(w http.ResponseWriter, r *http.Request) {
	var input LoginInput
	if err := httpx.DecodeJSON(w, r, &input); err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	result, err := h.service.Login(r.Context(), input)
	if err != nil {
		httpx.WriteProblem(w, r, err)
		return
	}

	h.setRefreshCookie(w, result.RefreshToken)
	httpx.JSON(w, http.StatusOK, result)
}

func (h *Handler) Logout(w http.ResponseWriter, r *http.Request) {
	if cookie, err := r.Cookie(RefreshCookieName); err == nil && cookie.Value != "" {
		h.service.Logout(r.Context(), cookie.Value)
	}
	h.clearRefreshCookie(w)
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) Refresh(w http.ResponseWriter, r *http.Request) {
	cookie, err := r.Cookie(RefreshCookieName)
	if err != nil || cookie.Value == "" {
		h.clearRefreshCookie(w)
		httpx.WriteProblem(w, r, apperr.Unauthorized("Refresh token is missing."))
		return
	}

	result, err := h.service.Refresh(r.Context(), cookie.Value)
	if err != nil {
		h.clearRefreshCookie(w)
		httpx.WriteProblem(w, r, err)
		return
	}

	h.setRefreshCookie(w, result.RefreshToken)
	httpx.JSON(w, http.StatusOK, result)
}

func (h *Handler) setRefreshCookie(w http.ResponseWriter, token string) {
	http.SetCookie(w, &http.Cookie{
		Name:     RefreshCookieName,
		Value:    token,
		Path:     "/api/auth",
		Domain:   h.cookieDomain,
		MaxAge:   int(h.refreshTTL.Seconds()),
		HttpOnly: true,
		Secure:   h.cookieSecure,
		SameSite: http.SameSiteLaxMode,
	})
}

func (h *Handler) clearRefreshCookie(w http.ResponseWriter) {
	http.SetCookie(w, &http.Cookie{
		Name:     RefreshCookieName,
		Value:    "",
		Path:     "/api/auth",
		Domain:   h.cookieDomain,
		MaxAge:   -1,
		HttpOnly: true,
		Secure:   h.cookieSecure,
		SameSite: http.SameSiteLaxMode,
	})
}
