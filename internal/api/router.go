package api

import (
	"context"
	"log/slog"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/ksqke/snippet-manager/internal/auth"
	"github.com/ksqke/snippet-manager/internal/export"
	"github.com/ksqke/snippet-manager/internal/platform/apperr"
	"github.com/ksqke/snippet-manager/internal/platform/config"
	"github.com/ksqke/snippet-manager/internal/platform/httpx"
	appmw "github.com/ksqke/snippet-manager/internal/platform/middleware"
	"github.com/ksqke/snippet-manager/internal/share"
	"github.com/ksqke/snippet-manager/internal/snippet"
)

type Dependencies struct {
	Config  config.Config
	Logger  *slog.Logger
	DB      *pgxpool.Pool
	Auth    *auth.Handler
	AuthMW  *auth.Authenticator
	Snippet *snippet.Handler
	Share   *share.Handler
	Export  *export.Handler
	WebDir  string
}

func NewRouter(deps Dependencies) http.Handler {
	router := chi.NewRouter()

	router.Use(middleware.RequestID)
	router.Use(middleware.RealIP)
	router.Use(appmw.RequestLogger(deps.Logger))
	router.Use(appmw.Recoverer(deps.Logger))
	router.Use(cors.Handler(cors.Options{
		AllowedOrigins:   deps.Config.CORSOrigins,
		AllowedMethods:   []string{http.MethodGet, http.MethodPost, http.MethodPatch, http.MethodDelete, http.MethodOptions},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type", "X-Request-Id"},
		ExposedHeaders:   []string{"X-Request-Id"},
		AllowCredentials: true,
		MaxAge:           300,
	}))

	router.MethodNotAllowed(func(w http.ResponseWriter, r *http.Request) {
		httpx.WriteProblem(w, r, apperr.New(http.StatusMethodNotAllowed, "Method Not Allowed", "This method is not allowed for the route."))
	})

	if staticHandler, ok := newSPAHandler(deps.WebDir, deps.Logger); ok {
		router.NotFound(staticHandler.ServeHTTP)
	} else {
		router.NotFound(func(w http.ResponseWriter, r *http.Request) {
			httpx.WriteProblem(w, r, apperr.NotFound("Route not found."))
		})
		router.Get("/", func(w http.ResponseWriter, r *http.Request) {
			http.Redirect(w, r, "/docs", http.StatusFound)
		})
	}
	router.Get("/healthz", healthHandler(deps.DB))
	router.Get("/readyz", healthHandler(deps.DB))

	// Scalar API reference and the OpenAPI document it renders.
	docsHandler := scalarDocsHandler(deps.Config.ScalarCDNURL)
	router.Get("/docs", docsHandler)
	router.Get("/docs/", docsHandler)
	router.Get("/api/docs", docsHandler)
	router.Get("/api/docs/", docsHandler)
	router.Get("/openapi.yaml", openAPISpecHandler(deps.Config.PublicAPIURL))

	router.Route("/api", func(api chi.Router) {
		api.Post("/auth/register", deps.Auth.Register)
		api.Post("/auth/login", deps.Auth.Login)
		api.Post("/auth/refresh", deps.Auth.Refresh)
		api.Post("/auth/logout", deps.Auth.Logout)

		api.Get("/share/{token}", deps.Share.Get)
		api.Get("/users/{username}/stats", deps.Snippet.AuthorStats)

		api.Group(func(public chi.Router) {
			public.Use(deps.AuthMW.Optional)
			public.Get("/snippets", deps.Snippet.List)
			public.Get("/snippets/{id}", deps.Snippet.Get)
			public.Get("/snippets/{id}/export", deps.Export.Export)
			public.Get("/stats", deps.Snippet.Stats)
			public.Get("/tags", deps.Snippet.Tags)
		})

		api.Group(func(protected chi.Router) {
			protected.Use(deps.AuthMW.Require)
			protected.Post("/snippets", deps.Snippet.Create)
			protected.Patch("/snippets/{id}", deps.Snippet.Update)
			protected.Delete("/snippets/{id}", deps.Snippet.Delete)
			protected.Post("/snippets/{id}/star", deps.Snippet.Star)
			protected.Post("/snippets/{id}/share", deps.Share.Create)
		})
	})

	return router
}

func healthHandler(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
		defer cancel()

		if err := pool.Ping(ctx); err != nil {
			httpx.WriteProblem(w, r, apperr.New(http.StatusServiceUnavailable, "Service Unavailable", "Database is not reachable."))
			return
		}

		httpx.JSON(w, http.StatusOK, map[string]string{"status": "ok"})
	}
}
