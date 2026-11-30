package config

import (
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"
)

const (
	defaultAccessSecret  = "dev-access-secret-change-me"
	defaultRefreshSecret = "dev-refresh-secret-change-me"
)

type Config struct {
	Env             string
	HTTPAddr        string
	DatabaseURL     string
	DBMaxConns      int32
	AccessSecret    string
	RefreshSecret   string
	AccessTTL       time.Duration
	RefreshTTL      time.Duration
	CookieSecure    bool
	CookieDomain    string
	CORSOrigins     []string
	PublicBaseURL   string
	ShareTTL        time.Duration
	BcryptCost      int
	GitHubToken     string
	GitHubAPIURL    string
	ShutdownTimeout time.Duration
}

func Load() (Config, error) {
	cfg := Config{
		Env:             getString("APP_ENV", "development"),
		HTTPAddr:        getString("HTTP_ADDR", ":8080"),
		DatabaseURL:     getString("DATABASE_URL", "postgres://postgres:postgres@localhost:5432/snippet?sslmode=disable"),
		DBMaxConns:      int32(getInt("DB_MAX_CONNS", 10)),
		AccessSecret:    getString("JWT_ACCESS_SECRET", defaultAccessSecret),
		RefreshSecret:   getString("JWT_REFRESH_SECRET", defaultRefreshSecret),
		AccessTTL:       getDuration("ACCESS_TOKEN_TTL", 15*time.Minute),
		RefreshTTL:      getDuration("REFRESH_TOKEN_TTL", 7*24*time.Hour),
		CookieSecure:    getBool("COOKIE_SECURE", getString("APP_ENV", "development") == "production"),
		CookieDomain:    getString("COOKIE_DOMAIN", ""),
		CORSOrigins:     splitCSV(getString("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")),
		PublicBaseURL:   strings.TrimRight(getString("PUBLIC_BASE_URL", "http://localhost:5173"), "/"),
		ShareTTL:        getDuration("SHARE_TOKEN_TTL", 7*24*time.Hour),
		BcryptCost:      getInt("BCRYPT_COST", 12),
		GitHubToken:     getString("GITHUB_TOKEN", ""),
		GitHubAPIURL:    getString("GITHUB_API_URL", "https://api.github.com"),
		ShutdownTimeout: getDuration("SHUTDOWN_TIMEOUT", 10*time.Second),
	}

	if cfg.Env == "production" {
		if cfg.AccessSecret == defaultAccessSecret || cfg.RefreshSecret == defaultRefreshSecret {
			return Config{}, fmt.Errorf("JWT secrets must be configured in production")
		}
		if cfg.CookieSecure == false {
			return Config{}, fmt.Errorf("COOKIE_SECURE must be true in production")
		}
	}

	if cfg.BcryptCost < 4 || cfg.BcryptCost > 15 {
		return Config{}, fmt.Errorf("BCRYPT_COST must be between 4 and 15")
	}
	if cfg.DBMaxConns < 1 {
		return Config{}, fmt.Errorf("DB_MAX_CONNS must be positive")
	}
	if cfg.AccessTTL <= 0 || cfg.RefreshTTL <= 0 || cfg.ShareTTL <= 0 {
		return Config{}, fmt.Errorf("token TTLs must be positive")
	}
	if len(cfg.CORSOrigins) == 0 {
		return Config{}, fmt.Errorf("CORS_ORIGINS must contain at least one origin")
	}

	return cfg, nil
}

func getString(key, fallback string) string {
	value, ok := os.LookupEnv(key)
	if !ok || strings.TrimSpace(value) == "" {
		return fallback
	}
	return strings.TrimSpace(value)
}

func getInt(key string, fallback int) int {
	value, ok := os.LookupEnv(key)
	if !ok || strings.TrimSpace(value) == "" {
		return fallback
	}
	parsed, err := strconv.Atoi(strings.TrimSpace(value))
	if err != nil {
		return fallback
	}
	return parsed
}

func getBool(key string, fallback bool) bool {
	value, ok := os.LookupEnv(key)
	if !ok || strings.TrimSpace(value) == "" {
		return fallback
	}
	parsed, err := strconv.ParseBool(strings.TrimSpace(value))
	if err != nil {
		return fallback
	}
	return parsed
}

func getDuration(key string, fallback time.Duration) time.Duration {
	value, ok := os.LookupEnv(key)
	if !ok || strings.TrimSpace(value) == "" {
		return fallback
	}
	parsed, err := time.ParseDuration(strings.TrimSpace(value))
	if err != nil {
		return fallback
	}
	return parsed
}

func splitCSV(value string) []string {
	parts := strings.Split(value, ",")
	result := make([]string, 0, len(parts))
	for _, part := range parts {
		if trimmed := strings.TrimSpace(part); trimmed != "" {
			result = append(result, trimmed)
		}
	}
	return result
}
