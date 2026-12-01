package api

import (
	"log/slog"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/ksqke/snippet-manager/internal/platform/apperr"
	"github.com/ksqke/snippet-manager/internal/platform/httpx"
)

// newSPAHandler serves the built React application and falls back to
// index.html for client-side routes such as /new or /s/:slug.
func newSPAHandler(webDir string, log *slog.Logger) (http.Handler, bool) {
	if strings.TrimSpace(webDir) == "" {
		return nil, false
	}

	absDir, err := filepath.Abs(webDir)
	if err != nil {
		return nil, false
	}

	indexPath := filepath.Join(absDir, "index.html")
	if _, err := os.Stat(indexPath); err != nil {
		if !os.IsNotExist(err) {
			log.Warn("web dist is not readable", "dir", absDir, "error", err)
		}
		return nil, false
	}

	fileServer := http.FileServer(http.Dir(absDir))

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			httpx.WriteProblem(w, r, apperr.New(http.StatusMethodNotAllowed, "Method Not Allowed", "Use GET for web pages."))
			return
		}

		cleanPath := filepath.Clean("/" + r.URL.Path)
		if cleanPath == "/api" || strings.HasPrefix(cleanPath, "/api/") {
			httpx.WriteProblem(w, r, apperr.NotFound("Route not found."))
			return
		}

		relative := strings.TrimPrefix(cleanPath, "/")
		filePath := filepath.Join(absDir, relative)

		if filePath != absDir && !strings.HasPrefix(filePath, absDir+string(os.PathSeparator)) {
			httpx.WriteProblem(w, r, apperr.NotFound("Route not found."))
			return
		}

		if info, err := os.Stat(filePath); err == nil && !info.IsDir() {
			if strings.HasPrefix(cleanPath, "/assets/") {
				w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
			} else {
				w.Header().Set("Cache-Control", "public, max-age=300")
			}
			fileServer.ServeHTTP(w, r)
			return
		}

		if strings.HasPrefix(cleanPath, "/assets/") {
			httpx.WriteProblem(w, r, apperr.NotFound("Asset not found."))
			return
		}

		w.Header().Set("Cache-Control", "no-cache")
		http.ServeFile(w, r, indexPath)
	}), true
}
