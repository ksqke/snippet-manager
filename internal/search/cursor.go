package search

import (
	"encoding/base64"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"github.com/google/uuid"
)

var ErrInvalidCursor = errors.New("invalid cursor")

type Cursor struct {
	Sort      Sort       `json:"s"`
	Rank      *float64   `json:"r,omitempty"`
	Stars     *int       `json:"c,omitempty"`
	CreatedAt *time.Time `json:"t,omitempty"`
	Title     *string    `json:"n,omitempty"`
	ID        uuid.UUID  `json:"id"`
}

func EncodeCursor(cursor Cursor) (string, error) {
	payload, err := json.Marshal(cursor)
	if err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(payload), nil
}

func DecodeCursor(raw string) (*Cursor, error) {
	if strings.TrimSpace(raw) == "" {
		return nil, nil
	}

	payload, err := base64.RawURLEncoding.DecodeString(raw)
	if err != nil {
		return nil, ErrInvalidCursor
	}

	var cursor Cursor
	if err := json.Unmarshal(payload, &cursor); err != nil {
		return nil, ErrInvalidCursor
	}

	if cursor.ID == uuid.Nil || !cursor.validForSort(cursor.Sort) {
		return nil, ErrInvalidCursor
	}

	return &cursor, nil
}

func (c Cursor) ValidateFor(sort Sort, hasQuery bool) error {
	if c.Sort != sort {
		return ErrInvalidCursor
	}

	switch sort {
	case SortBest:
		if hasQuery && c.Rank == nil {
			return ErrInvalidCursor
		}
		if !hasQuery && c.Stars == nil {
			return ErrInvalidCursor
		}
	case SortStars:
		if c.Stars == nil {
			return ErrInvalidCursor
		}
	case SortNewest:
		if c.CreatedAt == nil {
			return ErrInvalidCursor
		}
	case SortTitle:
		if c.Title == nil {
			return ErrInvalidCursor
		}
	}

	return nil
}

func (c Cursor) validForSort(sort Sort) bool {
	switch sort {
	case SortBest:
		return c.Rank != nil || c.Stars != nil
	case SortStars:
		return c.Stars != nil
	case SortNewest:
		return c.CreatedAt != nil
	case SortTitle:
		return c.Title != nil
	default:
		return false
	}
}

func NewCursor(sort Sort, id uuid.UUID) Cursor {
	return Cursor{Sort: sort, ID: id}
}
