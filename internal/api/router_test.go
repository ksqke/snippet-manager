package api

import (
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/ksqke/snippet-manager/internal/platform/config"
)

func TestDocsRoutesAreWired(t *testing.T) {
	log := slog.New(slog.NewTextHandler(io.Discard, nil))
	router := NewRouter(Dependencies{
		Config: config.Config{
			CORSOrigins:  []string{"http://localhost:5173"},
			ScalarCDNURL: "https://cdn.example/scalar.js",
		},
		Logger: log,
	})

	for _, path := range []string{"/docs", "/docs/", "/api/docs", "/api/docs/", "/openapi.yaml"} {
		recorder := httptest.NewRecorder()
		request := httptest.NewRequest(http.MethodGet, path, nil)
		router.ServeHTTP(recorder, request)

		if recorder.Code != http.StatusOK {
			t.Fatalf("%s status = %d, want 200", path, recorder.Code)
		}
	}

	recorder := httptest.NewRecorder()
	router.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, "/", nil))
	if recorder.Code != http.StatusFound {
		t.Fatalf("root status = %d, want 302", recorder.Code)
	}
	if location := recorder.Header().Get("Location"); location != "/docs" {
		t.Fatalf("root redirect = %q, want /docs", location)
	}
}
