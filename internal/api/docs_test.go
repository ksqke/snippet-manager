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

	scalarDocsHandler(recorder, request)

	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", recorder.Code)
	}
	if contentType := recorder.Header().Get("Content-Type"); !strings.HasPrefix(contentType, "text/html") {
		t.Fatalf("content type = %q, want text/html", contentType)
	}

	body := recorder.Body.String()
	for _, expected := range []string{
		"@scalar/api-reference",
		`data-url="/openapi.yaml"`,
		"snip. API Reference",
	} {
		if !strings.Contains(body, expected) {
			t.Fatalf("docs HTML missing %q", expected)
		}
	}
}

func TestOpenAPISpecHandler(t *testing.T) {
	request := httptest.NewRequest(http.MethodGet, "/openapi.yaml", nil)
	recorder := httptest.NewRecorder()

	openAPISpecHandler(recorder, request)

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
}
