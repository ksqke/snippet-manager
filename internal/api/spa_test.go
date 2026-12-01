package api

import (
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestSPAHandler(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "index.html"), []byte("<html>snip</html>"), 0o600); err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(filepath.Join(dir, "assets"), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "assets", "app.js"), []byte("console.log('ok')"), 0o600); err != nil {
		t.Fatal(err)
	}

	handler, ok := newSPAHandler(dir, slog.New(slog.NewTextHandler(io.Discard, nil)))
	if !ok {
		t.Fatal("expected SPA handler to be enabled")
	}

	tests := []struct {
		path       string
		wantStatus int
		wantBody   string
		wantType   string
	}{
		{path: "/", wantStatus: http.StatusOK, wantBody: "snip", wantType: "text/html"},
		{path: "/new", wantStatus: http.StatusOK, wantBody: "snip", wantType: "text/html"},
		{path: "/s/use-debounced-value", wantStatus: http.StatusOK, wantBody: "snip", wantType: "text/html"},
		{path: "/assets/app.js", wantStatus: http.StatusOK, wantBody: "console.log", wantType: "javascript"},
		{path: "/api/nope", wantStatus: http.StatusNotFound, wantBody: "Route not found", wantType: "application/problem+json"},
	}

	for _, test := range tests {
		t.Run(test.path, func(t *testing.T) {
			recorder := httptest.NewRecorder()
			handler.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, test.path, nil))

			if recorder.Code != test.wantStatus {
				t.Fatalf("status = %d, want %d", recorder.Code, test.wantStatus)
			}
			if !strings.Contains(recorder.Body.String(), test.wantBody) {
				t.Fatalf("body = %q, want to contain %q", recorder.Body.String(), test.wantBody)
			}
			if contentType := recorder.Header().Get("Content-Type"); !strings.Contains(contentType, test.wantType) {
				t.Fatalf("content type = %q, want to contain %q", contentType, test.wantType)
			}
		})
	}
}

func TestSPAHandlerDisabledWithoutIndex(t *testing.T) {
	if _, ok := newSPAHandler(t.TempDir(), slog.New(slog.NewTextHandler(io.Discard, nil))); ok {
		t.Fatal("expected SPA handler to be disabled")
	}
}
