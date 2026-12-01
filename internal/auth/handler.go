package auth

import (
	"net/http"
	"time"

	"github.com/ksqke/snippet-manager/internal/platform/apperr"
	"github.com/ksqke/snippet-manager/internal/platform/httpx"
)

type CookieOptions struct {
	Name     string
	Path     string
	Domain   string
	Secure   bool
	SameSite http.SameSite
	TTL      time.Duration
}

type Handler struct {
	service *Service
	cookies CookieOptions
}

func NewHandler(service *Service, cookies CookieOptions) *Handler {
	return &Handler{service: service, cookies: cookies}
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
	if cookie, err := r.Cookie(h.cookies.Name); err == nil && cookie.Value != "" {
		h.service.Logout(r.Context(), cookie.Value)
	}
	h.clearRefreshCookie(w)
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) Refresh(w http.ResponseWriter, r *http.Request) {
	cookie, err := r.Cookie(h.cookies.Name)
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
		Name:     h.cookies.Name,
		Value:    token,
		Path:     h.cookies.Path,
		Domain:   h.cookies.Domain,
		MaxAge:   int(h.cookies.TTL.Seconds()),
		HttpOnly: true,
		Secure:   h.cookies.Secure,
		SameSite: h.cookies.SameSite,
	})
}

func (h *Handler) clearRefreshCookie(w http.ResponseWriter) {
	http.SetCookie(w, &http.Cookie{
		Name:     h.cookies.Name,
		Value:    "",
		Path:     h.cookies.Path,
		Domain:   h.cookies.Domain,
		MaxAge:   -1,
		HttpOnly: true,
		Secure:   h.cookies.Secure,
		SameSite: h.cookies.SameSite,
	})
}
