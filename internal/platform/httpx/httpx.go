package httpx

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"

	"github.com/ksqke/snippet-manager/internal/platform/apperr"
)

const maxJSONBody = 1 << 20 // 1 MiB

type Problem struct {
	Type     string            `json:"type"`
	Title    string            `json:"title"`
	Status   int               `json:"status"`
	Detail   string            `json:"detail,omitempty"`
	Instance string            `json:"instance,omitempty"`
	Errors   map[string]string `json:"errors,omitempty"`
}

func JSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if value == nil || status == http.StatusNoContent {
		return
	}
	if err := json.NewEncoder(w).Encode(value); err != nil {
		// The status has already been written; the logger middleware records it.
		return
	}
}

func DecodeJSON(w http.ResponseWriter, r *http.Request, dst any) error {
	r.Body = http.MaxBytesReader(w, r.Body, maxJSONBody)

	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()

	if err := decoder.Decode(dst); err != nil {
		if errors.Is(err, io.EOF) {
			return apperr.BadRequest("Request body is required.")
		}
		return apperr.BadRequest(fmt.Sprintf("Invalid JSON body: %v", err))
	}

	if err := decoder.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		return apperr.BadRequest("Request body must contain a single JSON object.")
	}

	return nil
}

func WriteProblem(w http.ResponseWriter, r *http.Request, err error) {
	problem := Problem{
		Type:     "about:blank",
		Instance: r.URL.Path,
	}

	var apiErr *apperr.Error
	if errors.As(err, &apiErr) {
		problem.Title = apiErr.Title
		problem.Status = apiErr.Status
		problem.Detail = apiErr.Detail
		problem.Errors = apiErr.Fields
	} else {
		problem.Title = "Internal Server Error"
		problem.Status = http.StatusInternalServerError
		problem.Detail = "An unexpected error occurred."
	}

	w.Header().Set("Content-Type", "application/problem+json; charset=utf-8")
	w.WriteHeader(problem.Status)
	_ = json.NewEncoder(w).Encode(problem)
}
