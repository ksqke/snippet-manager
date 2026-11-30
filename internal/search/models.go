package search

import (
	"errors"

	"github.com/google/uuid"
)

type Scope string

const (
	ScopeAll     Scope = "all"
	ScopeMine    Scope = "mine"
	ScopeStarred Scope = "starred"
)

type Sort string

const (
	SortBest   Sort = "best"
	SortNewest Sort = "newest"
	SortStars  Sort = "stars"
	SortTitle  Sort = "title"
)

func ParseScope(value string) (Scope, error) {
	switch Scope(value) {
	case "", ScopeAll:
		return ScopeAll, nil
	case ScopeMine:
		return ScopeMine, nil
	case ScopeStarred:
		return ScopeStarred, nil
	default:
		return "", errors.New("scope must be one of all, mine or starred")
	}
}

func ParseSort(value string) (Sort, error) {
	switch Sort(value) {
	case "", SortBest, "relevance":
		return SortBest, nil
	case SortNewest, "date":
		return SortNewest, nil
	case SortStars:
		return SortStars, nil
	case SortTitle:
		return SortTitle, nil
	default:
		return "", errors.New("sort must be one of best, newest, stars or title")
	}
}

type Params struct {
	Query    string
	Language string
	Tags     []string
	Author   string
	Scope    Scope
	Sort     Sort
	ViewerID *uuid.UUID
	Cursor   *Cursor
	Limit    int
}

func (p Params) Normalize() Params {
	if p.Scope == "" {
		p.Scope = ScopeAll
	}
	if p.Sort == "" {
		p.Sort = SortBest
	}
	if p.Limit <= 0 {
		p.Limit = 20
	}
	if p.Limit > 100 {
		p.Limit = 100
	}
	return p
}
