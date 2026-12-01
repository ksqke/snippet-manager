package api

import (
	"bytes"
	_ "embed"
	"net/http"
	"strings"
)

//go:embed openapi.yaml
var openAPISpec []byte

const scalarHTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="snip. REST API reference" />
    <title>snip. API Reference</title>
    <style>
      html,
      body {
        margin: 0;
        padding: 0;
      }
    </style>
  </head>
  <body>
    <script
      id="api-reference"
      data-url="/openapi.yaml"
    ></script>
    <script src="{{SCALAR_CDN_URL}}"></script>
    <noscript>
      <p style="font-family: system-ui, sans-serif; padding: 24px">
        Scalar requires JavaScript. The raw OpenAPI document is available at
        <a href="/openapi.yaml">/openapi.yaml</a>.
      </p>
    </noscript>
  </body>
</html>
`

func scalarDocsHandler(scalarCDNURL string) http.HandlerFunc {
	html := strings.ReplaceAll(scalarHTML, "{{SCALAR_CDN_URL}}", scalarCDNURL)

	return func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(html))
	}
}

func openAPISpecHandler(publicAPIURL string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		baseURL := strings.TrimRight(publicAPIURL, "/")
		if baseURL == "" {
			baseURL = requestBaseURL(r)
		}

		spec := bytes.Replace(openAPISpec, []byte("http://localhost:8080"), []byte(baseURL), 1)

		w.Header().Set("Content-Type", "application/yaml; charset=utf-8")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Cache-Control", "public, max-age=60")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(spec)
	}
}

func requestBaseURL(r *http.Request) string {
	scheme := "http"
	forwardedProto := strings.TrimSpace(strings.Split(r.Header.Get("X-Forwarded-Proto"), ",")[0])
	if r.TLS != nil || strings.EqualFold(forwardedProto, "https") {
		scheme = "https"
	}

	host := strings.TrimSpace(r.Host)
	if host == "" {
		host = "localhost:8080"
	}

	return scheme + "://" + host
}
