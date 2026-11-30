package search

import (
	"fmt"
	"strings"
)

type Statement struct {
	SQL  string
	Args []any
}

type ListStatements struct {
	Items Statement
	Count Statement
}

func BuildList(input Params) (ListStatements, error) {
	p := input.Normalize()

	if (p.Scope == ScopeMine || p.Scope == ScopeStarred) && p.ViewerID == nil {
		return ListStatements{}, fmt.Errorf("scope %s requires an authenticated viewer", p.Scope)
	}
	if p.Cursor != nil {
		if err := p.Cursor.ValidateFor(p.Sort, strings.TrimSpace(p.Query) != ""); err != nil {
			return ListStatements{}, err
		}
	}

	where, filterArgs, qArg, viewerArg := buildFilters(p, true)
	countWhere, countArgs, _, _ := buildFilters(p, false)

	rankExpr := "0::real"
	if qArg != "" {
		rankExpr = fmt.Sprintf("ts_rank_cd(s.search_vector, websearch_to_tsquery('simple', %s))", qArg)
	}

	starredExpr := "false"
	if viewerArg != "" {
		starredExpr = fmt.Sprintf(
			`EXISTS (SELECT 1 FROM stars star_self WHERE star_self.snippet_id = s.id AND star_self.user_id = %s)`,
			viewerArg,
		)
	}

	tagsExpr := `COALESCE(array_agg(DISTINCT tg.name) FILTER (WHERE tg.name IS NOT NULL), '{}'::text[])`

	itemsSQL := fmt.Sprintf(`
WITH matched AS (
  SELECT
    s.id, s.user_id, s.title, s.description, s.code, s.language,
    s.visibility, s.slug, s.created_at, s.updated_at,
    %s AS rank,
    (SELECT count(*)::int FROM stars star_rows WHERE star_rows.snippet_id = s.id) AS star_count,
    %s AS starred,
    %s AS tags,
    u.id AS author_id,
    u.username AS author_username
  FROM snippets s
  JOIN users u ON u.id = s.user_id
  LEFT JOIN snippet_tags stg ON stg.snippet_id = s.id
  LEFT JOIN tags tg ON tg.id = stg.tag_id
  WHERE %s
  GROUP BY s.id, u.id
)
SELECT
  id, user_id, title, description, code, language, visibility, slug,
  created_at, updated_at, rank, star_count, starred, tags,
  author_id, author_username
FROM matched
`, rankExpr, starredExpr, tagsExpr, where)

	itemsArgs := append([]any{}, filterArgs...)
	addItemArg := func(value any) string {
		itemsArgs = append(itemsArgs, value)
		return fmt.Sprintf("$%d", len(itemsArgs))
	}

	if p.Cursor != nil {
		idArg := addItemArg(p.Cursor.ID)
		switch p.Sort {
		case SortBest:
			if strings.TrimSpace(p.Query) != "" {
				rankArg := addItemArg(*p.Cursor.Rank)
				itemsSQL += fmt.Sprintf("WHERE (rank, id) < (%s::real, %s::uuid)\n", rankArg, idArg)
			} else {
				starsArg := addItemArg(*p.Cursor.Stars)
				itemsSQL += fmt.Sprintf("WHERE (star_count, id) < (%s::int, %s::uuid)\n", starsArg, idArg)
			}
		case SortStars:
			starsArg := addItemArg(*p.Cursor.Stars)
			itemsSQL += fmt.Sprintf("WHERE (star_count, id) < (%s::int, %s::uuid)\n", starsArg, idArg)
		case SortNewest:
			createdArg := addItemArg(*p.Cursor.CreatedAt)
			itemsSQL += fmt.Sprintf("WHERE (created_at, id) < (%s::timestamptz, %s::uuid)\n", createdArg, idArg)
		case SortTitle:
			titleArg := addItemArg(*p.Cursor.Title)
			itemsSQL += fmt.Sprintf("WHERE (lower(title), id) > (%s::text, %s::uuid)\n", titleArg, idArg)
		}
	}

	switch {
	case p.Sort == SortTitle:
		itemsSQL += "ORDER BY lower(title) ASC, id ASC\n"
	case p.Sort == SortNewest:
		itemsSQL += "ORDER BY created_at DESC, id DESC\n"
	case p.Sort == SortBest && strings.TrimSpace(p.Query) != "":
		itemsSQL += "ORDER BY rank DESC, id DESC\n"
	default:
		itemsSQL += "ORDER BY star_count DESC, id DESC\n"
	}

	limitArg := addItemArg(p.Limit + 1)
	itemsSQL += fmt.Sprintf("LIMIT %s\n", limitArg)

	countSQL := fmt.Sprintf(`
SELECT count(*)::bigint
FROM snippets s
JOIN users u ON u.id = s.user_id
WHERE %s
`, countWhere)

	return ListStatements{
		Items: Statement{SQL: itemsSQL, Args: itemsArgs},
		Count: Statement{SQL: countSQL, Args: countArgs},
	}, nil
}

func buildFilters(p Params, includeViewerForSelect bool) (where string, args []any, qArg, viewerArg string) {
	parts := make([]string, 0, 8)

	add := func(value any) string {
		args = append(args, value)
		return fmt.Sprintf("$%d", len(args))
	}

	switch p.Scope {
	case ScopeMine:
		viewerArg = add(*p.ViewerID)
		parts = append(parts, "s.user_id = "+viewerArg)
	case ScopeStarred:
		viewerArg = add(*p.ViewerID)
		parts = append(parts, "(s.visibility = 'public' OR s.user_id = "+viewerArg+")")
		parts = append(parts, "EXISTS (SELECT 1 FROM stars star_scope WHERE star_scope.snippet_id = s.id AND star_scope.user_id = "+viewerArg+")")
	default:
		parts = append(parts, "s.visibility = 'public'")
	}

	if p.Author != "" {
		authorArg := add(p.Author)
		parts = append(parts, "u.username = "+authorArg)
	}

	if p.Language != "" {
		languageArg := add(p.Language)
		parts = append(parts, "s.language = "+languageArg)
	}

	if len(p.Tags) > 0 {
		tagsArg := add(p.Tags)
		parts = append(parts, fmt.Sprintf(`(
  SELECT count(DISTINCT tag_filter.name)
  FROM snippet_tags stg_filter
  JOIN tags tag_filter ON tag_filter.id = stg_filter.tag_id
  WHERE stg_filter.snippet_id = s.id AND tag_filter.name = ANY(%s)
) = cardinality(%s)`, tagsArg, tagsArg))
	}

	if query := strings.TrimSpace(p.Query); query != "" {
		qArg = add(query)
		parts = append(parts, fmt.Sprintf(`(
  s.search_vector @@ websearch_to_tsquery('simple', %s)
  OR s.title ILIKE '%%' || %s || '%%'
  OR s.description ILIKE '%%' || %s || '%%'
  OR s.code ILIKE '%%' || %s || '%%'
)`, qArg, qArg, qArg, qArg))
	}

	// The items query needs a viewer argument for the per-row "starred" flag,
	// even when the scope itself is not personalized. The count query does not
	// select that flag, so it must not receive the extra unused parameter.
	if includeViewerForSelect && p.ViewerID != nil && viewerArg == "" {
		viewerArg = add(*p.ViewerID)
	}

	return strings.Join(parts, "\n  AND "), args, qArg, viewerArg
}
