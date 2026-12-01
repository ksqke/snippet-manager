package config

import (
	"fmt"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"
)

const (
	defaultEnv          = "development"
	defaultServiceName  = "snip-api"
	defaultHTTPAddr     = ":8080"
	defaultDatabaseURL  = "postgres://postgres:postgres@localhost:5432/snippet?sslmode=disable"
	defaultJWTIssuer    = "snip-api"
	defaultCookieName   = "snip_refresh"
	defaultCookiePath   = "/api/auth"
	defaultCookieSite   = "lax"
	defaultPublicBase   = "http://localhost:5173"
	defaultCORSOrigins  = "http://localhost:5173,http://127.0.0.1:5173"
	defaultGitHubAPIURL = "https://api.github.com"
	defaultScalarCDNURL = "https://cdn.jsdelivr.net/npm/@scalar/api-reference@1"

	defaultAccessSecret  = "dev-access-secret-change-me"
	defaultRefreshSecret = "dev-refresh-secret-change-me"

	defaultAccessTTL         = 15 * time.Minute
	defaultRefreshTTL        = 7 * 24 * time.Hour
	defaultShareTTL          = 7 * 24 * time.Hour
	defaultShutdownTimeout   = 10 * time.Second
	defaultReadHeaderTimeout = 5 * time.Second
	defaultReadTimeout       = 15 * time.Second
	defaultWriteTimeout      = 30 * time.Second
	defaultIdleTimeout       = 60 * time.Second
)

type Config struct {
	Env         string
	ServiceName string
	HTTPAddr    string
	WebDir      string

	ReadHeaderTimeout time.Duration
	ReadTimeout       time.Duration
	WriteTimeout      time.Duration
	IdleTimeout       time.Duration
	ShutdownTimeout   time.Duration

	DatabaseURL string
	DBMaxConns  int32

	AccessSecret  string
	RefreshSecret string
	JWTIssuer     string
	AccessTTL     time.Duration
	RefreshTTL    time.Duration

	CookieName     string
	CookiePath     string
	CookieDomain   string
	CookieSecure   bool
	CookieSameSite http.SameSite

	CORSOrigins   []string
	PublicBaseURL string
	PublicAPIURL  string
	ShareTTL      time.Duration

	BcryptCost   int
	GitHubToken  string
	GitHubAPIURL string

	ScalarCDNURL string
}

func Load() (Config, error) {
	env := getString("APP_ENV", defaultEnv)
	sameSite, err := parseSameSite(getString("COOKIE_SAME_SITE", defaultCookieSite))
	if err != nil {
		return Config{}, err
	}

	cfg := Config{
		Env:         env,
		ServiceName: getString("SERVICE_NAME", defaultServiceName),
		HTTPAddr:    getString("HTTP_ADDR", defaultHTTPAddr),
		WebDir:      getString("WEB_DIST_DIR", "web/dist"),

		ReadHeaderTimeout: getDuration("HTTP_READ_HEADER_TIMEOUT", defaultReadHeaderTimeout),
		ReadTimeout:       getDuration("HTTP_READ_TIMEOUT", defaultReadTimeout),
		WriteTimeout:      getDuration("HTTP_WRITE_TIMEOUT", defaultWriteTimeout),
		IdleTimeout:       getDuration("HTTP_IDLE_TIMEOUT", defaultIdleTimeout),
		ShutdownTimeout:   getDuration("SHUTDOWN_TIMEOUT", defaultShutdownTimeout),

		DatabaseURL: getString("DATABASE_URL", defaultDatabaseURL),
		DBMaxConns:  int32(getInt("DB_MAX_CONNS", 10)),

		AccessSecret:  getString("JWT_ACCESS_SECRET", defaultAccessSecret),
		RefreshSecret: getString("JWT_REFRESH_SECRET", defaultRefreshSecret),
		JWTIssuer:     getString("JWT_ISSUER", defaultJWTIssuer),
		AccessTTL:     getDuration("ACCESS_TOKEN_TTL", defaultAccessTTL),
		RefreshTTL:    getDuration("REFRESH_TOKEN_TTL", defaultRefreshTTL),

		CookieName:     getString("COOKIE_NAME", defaultCookieName),
		CookiePath:     getString("COOKIE_PATH", defaultCookiePath),
		CookieDomain:   getString("COOKIE_DOMAIN", ""),
		CookieSecure:   getBool("COOKIE_SECURE", env == "production"),
		CookieSameSite: sameSite,

		CORSOrigins:   splitCSV(getString("CORS_ORIGINS", defaultCORSOrigins)),
		PublicBaseURL: strings.TrimRight(getString("PUBLIC_BASE_URL", defaultPublicBase), "/"),
		PublicAPIURL:  strings.TrimRight(getString("PUBLIC_API_URL", ""), "/"),
		ShareTTL:      getDuration("SHARE_TOKEN_TTL", defaultShareTTL),

		BcryptCost:   getInt("BCRYPT_COST", 12),
		GitHubToken:  getString("GITHUB_TOKEN", ""),
		GitHubAPIURL: strings.TrimRight(getString("GITHUB_API_URL", defaultGitHubAPIURL), "/"),

		ScalarCDNURL: getString("SCALAR_CDN_URL", defaultScalarCDNURL),
	}

	if cfg.Env == "production" {
		if cfg.AccessSecret == defaultAccessSecret || cfg.RefreshSecret == defaultRefreshSecret {
			return Config{}, fmt.Errorf("JWT secrets must be configured in production")
		}
		if !cfg.CookieSecure {
			return Config{}, fmt.Errorf("COOKIE_SECURE must be true in production")
		}
	}
	if cfg.CookieSameSite == http.SameSiteNoneMode && !cfg.CookieSecure {
		return Config{}, fmt.Errorf("COOKIE_SAME_SITE=none requires COOKIE_SECURE=true")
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
	if cfg.ReadHeaderTimeout <= 0 || cfg.ReadTimeout <= 0 || cfg.WriteTimeout <= 0 || cfg.IdleTimeout <= 0 || cfg.ShutdownTimeout <= 0 {
		return Config{}, fmt.Errorf("HTTP timeouts must be positive")
	}
	if len(cfg.CORSOrigins) == 0 {
		return Config{}, fmt.Errorf("CORS_ORIGINS must contain at least one origin")
	}
	if cfg.CookieName == "" || cfg.CookiePath == "" {
		return Config{}, fmt.Errorf("COOKIE_NAME and COOKIE_PATH must not be empty")
	}
	if cfg.JWTIssuer == "" {
		return Config{}, fmt.Errorf("JWT_ISSUER must not be empty")
	}

	return cfg, nil
}

func parseSameSite(value string) (http.SameSite, error) {
	switch strings.ToLower(strings.TrimSpace(value)) {
	case "", "lax":
		return http.SameSiteLaxMode, nil
	case "strict":
		return http.SameSiteStrictMode, nil
	case "none":
		return http.SameSiteNoneMode, nil
	default:
		return http.SameSiteDefaultMode, fmt.Errorf("COOKIE_SAME_SITE must be lax, strict or none")
	}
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
