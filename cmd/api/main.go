package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"

	"github.com/joho/godotenv"

	"github.com/ksqke/snippet-manager/internal/api"
	"github.com/ksqke/snippet-manager/internal/auth"
	"github.com/ksqke/snippet-manager/internal/export"
	"github.com/ksqke/snippet-manager/internal/platform/config"
	"github.com/ksqke/snippet-manager/internal/platform/db"
	"github.com/ksqke/snippet-manager/internal/platform/logger"
	"github.com/ksqke/snippet-manager/internal/share"
	"github.com/ksqke/snippet-manager/internal/snippet"
)

func main() {
	if err := run(); err != nil {
		slog.Error("api stopped", "error", err)
		os.Exit(1)
	}
}

func run() error {
	_ = godotenv.Load()

	cfg, err := config.Load()
	if err != nil {
		return fmt.Errorf("load config: %w", err)
	}

	log := logger.New(cfg.Env, cfg.ServiceName)
	ctx := context.Background()

	pool, err := db.Open(ctx, cfg.DatabaseURL, cfg.DBMaxConns)
	if err != nil {
		return err
	}
	defer pool.Close()

	tokens := auth.NewTokenManager(cfg.AccessSecret, cfg.RefreshSecret, cfg.AccessTTL, cfg.RefreshTTL, cfg.JWTIssuer)
	users := auth.NewPostgresRepository(pool)
	authService := auth.NewService(users, tokens, cfg.BcryptCost)
	authHandler := auth.NewHandler(authService, auth.CookieOptions{
		Name:     cfg.CookieName,
		Path:     cfg.CookiePath,
		Domain:   cfg.CookieDomain,
		Secure:   cfg.CookieSecure,
		SameSite: cfg.CookieSameSite,
		TTL:      cfg.RefreshTTL,
	})
	authenticator := auth.NewAuthenticator(authService)

	snippets := snippet.NewPostgresRepository(pool)
	snippetService := snippet.NewService(snippets)
	snippetHandler := snippet.NewHandler(snippetService)

	shareRepository := share.NewPostgresRepository(pool)
	shareService := share.NewService(shareRepository, snippets, cfg.ShareTTL, cfg.PublicBaseURL)
	shareHandler := share.NewHandler(shareService)

	exportService := export.NewService(snippetService, cfg.GitHubToken, cfg.GitHubAPIURL)
	exportHandler := export.NewHandler(exportService)

	router := api.NewRouter(api.Dependencies{
		Config:  cfg,
		Logger:  log,
		DB:      pool,
		Auth:    authHandler,
		AuthMW:  authenticator,
		Snippet: snippetHandler,
		Share:   shareHandler,
		Export:  exportHandler,
		WebDir:  cfg.WebDir,
	})

	server := &http.Server{
		Addr:              cfg.HTTPAddr,
		Handler:           router,
		ReadHeaderTimeout: cfg.ReadHeaderTimeout,
		ReadTimeout:       cfg.ReadTimeout,
		WriteTimeout:      cfg.WriteTimeout,
		IdleTimeout:       cfg.IdleTimeout,
	}

	serverErrors := make(chan error, 1)
	go func() {
		log.Info("api listening", "addr", cfg.HTTPAddr, "env", cfg.Env)
		serverErrors <- server.ListenAndServe()
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)

	select {
	case err := <-serverErrors:
		if !errors.Is(err, http.ErrServerClosed) {
			return fmt.Errorf("http server: %w", err)
		}
	case sig := <-stop:
		log.Info("shutting down", "signal", sig.String())
	}

	shutdownCtx, cancel := context.WithTimeout(context.Background(), cfg.ShutdownTimeout)
	defer cancel()

	if err := server.Shutdown(shutdownCtx); err != nil {
		return fmt.Errorf("graceful shutdown: %w", err)
	}

	log.Info("api stopped")
	return nil
}
