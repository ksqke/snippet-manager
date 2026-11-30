package auth

import (
	"context"
	"net/http"
	"strings"

	"github.com/ksqke/snippet-manager/internal/platform/apperr"
	"github.com/ksqke/snippet-manager/internal/platform/httpx"
)

type principalContextKey struct{}

type Authenticator struct {
	service *Service
}

func NewAuthenticator(service *Service) *Authenticator {
	return &Authenticator{service: service}
}

// Optional attaches a principal when a valid Bearer token is present and
// otherwise lets the request continue anonymously.
func (a *Authenticator) Optional(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		raw, ok := bearerToken(r)
		if ok {
			if principal, err := a.service.AuthenticateAccessToken(raw); err == nil {
				r = r.WithContext(context.WithValue(r.Context(), principalContextKey{}, principal))
			}
		}
		next.ServeHTTP(w, r)
	})
}

func (a *Authenticator) Require(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		raw, ok := bearerToken(r)
		if !ok {
			writeUnauthorized(w, r)
			return
		}

		principal, err := a.service.AuthenticateAccessToken(raw)
		if err != nil {
			writeUnauthorized(w, r)
			return
		}

		r = r.WithContext(context.WithValue(r.Context(), principalContextKey{}, principal))
		next.ServeHTTP(w, r)
	})
}

func PrincipalFrom(ctx context.Context) (Principal, bool) {
	principal, ok := ctx.Value(principalContextKey{}).(Principal)
	return principal, ok
}

func PrincipalPointer(ctx context.Context) *Principal {
	principal, ok := PrincipalFrom(ctx)
	if !ok {
		return nil
	}
	return &principal
}

func bearerToken(r *http.Request) (string, bool) {
	header := strings.TrimSpace(r.Header.Get("Authorization"))
	if header == "" {
		return "", false
	}

	parts := strings.Fields(header)
	if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
		return "", false
	}

	return parts[1], true
}

func writeUnauthorized(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("WWW-Authenticate", `Bearer realm="snip"`)
	httpx.WriteProblem(w, r, apperr.Unauthorized("Authentication is required."))
}
