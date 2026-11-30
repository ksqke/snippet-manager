package search

import (
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"
)

func TestCursorRoundTrip(t *testing.T) {
	id := uuid.New()
	rank := 1.25
	stars := 3
	createdAt := time.Now().UTC().Truncate(time.Microsecond)
	title := "debounce utility"

	cases := []struct {
		name   string
		cursor Cursor
		query  bool
	}{
		{name: "best with query", cursor: Cursor{Sort: SortBest, Rank: &rank, ID: id}, query: true},
		{name: "best without query", cursor: Cursor{Sort: SortBest, Stars: &stars, ID: id}},
		{name: "stars", cursor: Cursor{Sort: SortStars, Stars: &stars, ID: id}},
		{name: "newest", cursor: Cursor{Sort: SortNewest, CreatedAt: &createdAt, ID: id}},
		{name: "title", cursor: Cursor{Sort: SortTitle, Title: &title, ID: id}},
	}

	for _, test := range cases {
		t.Run(test.name, func(t *testing.T) {
			encoded, err := EncodeCursor(test.cursor)
			if err != nil {
				t.Fatalf("encode: %v", err)
			}

			decoded, err := DecodeCursor(encoded)
			if err != nil {
				t.Fatalf("decode: %v", err)
			}
			if err := decoded.ValidateFor(test.cursor.Sort, test.query); err != nil {
				t.Fatalf("validate: %v", err)
			}
			if decoded.ID != id {
				t.Fatalf("id = %s, want %s", decoded.ID, id)
			}
			if decoded.Sort != test.cursor.Sort {
				t.Fatalf("sort = %s, want %s", decoded.Sort, test.cursor.Sort)
			}
		})
	}
}

func TestCursorRejectsInvalidPayloads(t *testing.T) {
	if cursor, err := DecodeCursor(""); err != nil || cursor != nil {
		t.Fatalf("empty cursor should be nil, got %#v, %v", cursor, err)
	}

	if _, err := DecodeCursor("garbage"); !errors.Is(err, ErrInvalidCursor) {
		t.Fatalf("expected ErrInvalidCursor, got %v", err)
	}

	stars := 1
	id := uuid.New()
	encoded, err := EncodeCursor(Cursor{Sort: SortStars, Stars: &stars, ID: id})
	if err != nil {
		t.Fatalf("encode: %v", err)
	}

	decoded, err := DecodeCursor(encoded)
	if err != nil {
		t.Fatalf("decode: %v", err)
	}
	if err := decoded.ValidateFor(SortNewest, false); !errors.Is(err, ErrInvalidCursor) {
		t.Fatalf("expected sort mismatch, got %v", err)
	}
	if err := decoded.ValidateFor(SortStars, false); err != nil {
		t.Fatalf("expected valid stars cursor, got %v", err)
	}
}

func TestParseSortAliases(t *testing.T) {
	cases := map[string]Sort{
		"":          SortBest,
		"best":      SortBest,
		"relevance": SortBest,
		"newest":    SortNewest,
		"date":      SortNewest,
		"stars":     SortStars,
		"title":     SortTitle,
	}
	for input, want := range cases {
		got, err := ParseSort(input)
		if err != nil {
			t.Fatalf("ParseSort(%q): %v", input, err)
		}
		if got != want {
			t.Fatalf("ParseSort(%q) = %q, want %q", input, got, want)
		}
	}
	if _, err := ParseSort("random"); err == nil {
		t.Fatal("expected an error for an unknown sort")
	}
}

func TestBuildListKeepsViewerArgOutOfCountQuery(t *testing.T) {
	viewerID := uuid.New()
	statements, err := BuildList(Params{
		Scope:    ScopeAll,
		Sort:     SortBest,
		ViewerID: &viewerID,
		Limit:    20,
	})
	if err != nil {
		t.Fatalf("build list: %v", err)
	}

	if len(statements.Items.Args) != 2 {
		t.Fatalf("items args = %d, want 2 (viewer + limit)", len(statements.Items.Args))
	}
	if len(statements.Count.Args) != 0 {
		t.Fatalf("count args = %d, want 0", len(statements.Count.Args))
	}
	if !strings.Contains(statements.Items.SQL, "star_self") {
		t.Fatal("items query should compute the starred flag")
	}
	if strings.Contains(statements.Count.SQL, "star_self") {
		t.Fatal("count query should not compute the starred flag")
	}
}

func TestBuildListRequiresViewerForPersonalScope(t *testing.T) {
	if _, err := BuildList(Params{Scope: ScopeMine, Sort: SortBest, Limit: 20}); err == nil {
		t.Fatal("expected an error for mine scope without a viewer")
	}
	if _, err := BuildList(Params{Scope: ScopeStarred, Sort: SortBest, Limit: 20}); err == nil {
		t.Fatal("expected an error for starred scope without a viewer")
	}
}
