package api

import (
	"strings"
	"testing"

	"gopkg.in/yaml.v3"
)

func TestOpenAPISpecIsValidYAML(t *testing.T) {
	var document struct {
		OpenAPI    string         `yaml:"openapi"`
		Info       map[string]any `yaml:"info"`
		Paths      map[string]any `yaml:"paths"`
		Components map[string]any `yaml:"components"`
	}

	if err := yaml.Unmarshal(openAPISpec, &document); err != nil {
		t.Fatalf("parse OpenAPI YAML: %v", err)
	}
	if !strings.HasPrefix(document.OpenAPI, "3.") {
		t.Fatalf("unexpected OpenAPI version: %q", document.OpenAPI)
	}
	if len(document.Paths) < 8 {
		t.Fatalf("paths = %d, want at least 8", len(document.Paths))
	}
	if _, ok := document.Components["schemas"]; !ok {
		t.Fatal("components.schemas is missing")
	}
}
