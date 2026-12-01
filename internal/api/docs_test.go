package api

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestScalarDocsHandler(t *testing.T) {
	request := httptest.NewRequest(http.MethodGet, "/docs", nil)
	recorder := httptest.NewRecorder()

	scalarDocsHandler("https://cdn.example/scalar.js")(recorder, request)

	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", recorder.Code)
	}
	if contentType := recorder.Header().Get("Content-Type"); !strings.HasPrefix(contentType, "text/html") {
		t.Fatalf("content type = %q, want text/html", contentType)
	}

	body := recorder.Body.String()
	for _, expected := range []string{
		"https://cdn.example/scalar.js",
		`data-url="/openapi.yaml"`,
		"snip. API Reference",
	} {
		if !strings.Contains(body, expected) {
			t.Fatalf("docs HTML missing %q", expected)
		}
	}
}

func TestOpenAPISpecHandler(t *testing.T) {
	request := httptest.NewRequest(http.MethodGet, "http://example.com/openapi.yaml", nil)
	recorder := httptest.NewRecorder()

	openAPISpecHandler("")(recorder, request)

	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", recorder.Code)
	}
	if contentType := recorder.Header().Get("Content-Type"); !strings.HasPrefix(contentType, "application/yaml") {
		t.Fatalf("content type = %q, want application/yaml", contentType)
	}

	body := recorder.Body.String()
	for _, expected := range []string{
		"openapi: 3.0.3",
		"/api/snippets",
		"/api/auth/refresh",
		"refreshCookie",
	} {
		if !strings.Contains(body, expected) {
			t.Fatalf("OpenAPI document missing %q", expected)
		}
	}
	if len(openAPISpec) < 1000 {
		t.Fatalf("OpenAPI document looks too small: %d bytes", len(openAPISpec))
	}
	if strings.Contains(body, "url: http://localhost:8080") {
		t.Fatal("OpenAPI document served with a hardcoded localhost server")
	}
	if !strings.Contains(body, "url: http://example.com") {
		t.Fatal("OpenAPI document should use the request origin as the server")
	}
}

func TestOpenAPISpecHandlerUsesForwardedSchemeAndOverride(t *testing.T) {
	request := httptest.NewRequest(http.MethodGet, "http://example.com/openapi.yaml", nil)
	request.Header.Set("X-Forwarded-Proto", "https")
	recorder := httptest.NewRecorder()

	openAPISpecHandler("")(recorder, request)

	if !strings.Contains(recorder.Body.String(), "url: https://example.com") {
		t.Fatalf("expected https request origin, got %q", recorder.Body.String()[:300])
	}

	request = httptest.NewRequest(http.MethodGet, "http://example.com/openapi.yaml", nil)
	recorder = httptest.NewRecorder()
	openAPISpecHandler("https://api.example.com/")(recorder, request)

	if !strings.Contains(recorder.Body.String(), "url: https://api.example.com") {
		t.Fatalf("expected PUBLIC_API_URL override, got %q", recorder.Body.String()[:300])
	}
}
