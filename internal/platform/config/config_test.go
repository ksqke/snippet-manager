package config

import (
	"net/http"
	"testing"
)

func TestLoadParsesCookieSameSite(t *testing.T) {
	t.Setenv("APP_ENV", "development")
	t.Setenv("COOKIE_SAME_SITE", "strict")

	cfg, err := Load()
	if err != nil {
		t.Fatalf("load: %v", err)
	}
	if cfg.CookieSameSite != http.SameSiteStrictMode {
		t.Fatalf("same site = %v, want strict", cfg.CookieSameSite)
	}
	if cfg.CookieName == "" || cfg.JWTIssuer == "" || cfg.ServiceName == "" || cfg.WebDir == "" {
		t.Fatal("expected centralized defaults to be populated")
	}
}

func TestLoadRejectsInvalidSameSite(t *testing.T) {
	t.Setenv("APP_ENV", "development")
	t.Setenv("COOKIE_SAME_SITE", "sometimes")

	if _, err := Load(); err == nil {
		t.Fatal("expected invalid COOKIE_SAME_SITE to fail")
	}
}

func TestLoadRequiresSecretsInProduction(t *testing.T) {
	t.Setenv("APP_ENV", "production")
	t.Setenv("COOKIE_SECURE", "true")
	t.Setenv("JWT_ACCESS_SECRET", "")
	t.Setenv("JWT_REFRESH_SECRET", "")

	if _, err := Load(); err == nil {
		t.Fatal("expected default JWT secrets to be rejected in production")
	}
}
