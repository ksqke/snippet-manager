-- Demo data for snip.
-- Idempotent: safe to run more than once against an empty or seeded database.
-- Demo login: alex@example.com / correct-horse-battery

BEGIN;

INSERT INTO users (id, email, password_hash, username) VALUES
  ('11111111-1111-4111-8111-111111111111', 'alex@example.com', '$2a$10$pVf29PypRVhkCeIpiqbmxO8iqsV4vla6Y4jCSblRzTSMNC3uOSc0W', 'alexr'),
  ('22222222-2222-4222-8222-222222222222', 'priya@example.com', '$2a$10$pVf29PypRVhkCeIpiqbmxO8iqsV4vla6Y4jCSblRzTSMNC3uOSc0W', 'priya'),
  ('33333333-3333-4333-8333-333333333333', 'mira@example.com', '$2a$10$pVf29PypRVhkCeIpiqbmxO8iqsV4vla6Y4jCSblRzTSMNC3uOSc0W', 'mira'),
  ('44444444-4444-4444-8444-444444444444', 'jonas@example.com', '$2a$10$pVf29PypRVhkCeIpiqbmxO8iqsV4vla6Y4jCSblRzTSMNC3uOSc0W', 'jonas')
ON CONFLICT DO NOTHING;

INSERT INTO snippets (id, user_id, title, description, code, language, visibility, slug) VALUES
  (
    'a0000000-0000-4000-8000-000000000001',
    '11111111-1111-4111-8111-111111111111',
    'useDebouncedValue',
    'A tiny, SSR-safe React hook that returns a debounced copy of a value. Cancels pending timers and avoids stale closures.',
    $code$import { useEffect, useState } from 'react';

/**
 * Returns a debounced copy of a value.
 * Safe to use during SSR: no window access.
 * Cancels the pending timer on every change.
 */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);

    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}
$code$,
    'typescript', 'public', 'use-debounced-value'
  ),
  (
    'a0000000-0000-4000-8000-000000000002',
    '22222222-2222-4222-8222-222222222222',
    'useDebouncedCallback',
    'Debounce a callback without stale closures or memory leaks.',
    $code$import { useCallback, useEffect, useRef } from 'react';

type Callback<T extends unknown[]> = (...args: T) => void;

export function useDebouncedCallback<T extends unknown[]>(
  callback: Callback<T>,
  delay = 300,
): Callback<T> {
  const callbackRef = useRef(callback);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  return useCallback(
    (...args: T) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => callbackRef.current(...args), delay);
    },
    [delay],
  );
}
$code$,
    'typescript', 'public', 'use-debounced-callback'
  ),
  (
    'a0000000-0000-4000-8000-000000000003',
    '33333333-3333-4333-8333-333333333333',
    'Debounced search input',
    'A controlled input with a 300 ms debounce and URL-friendly state.',
    $code$import { useEffect, useState } from 'react';
import { useDebouncedValue } from './useDebouncedValue';

export function SearchInput({ onSearch }: { onSearch: (query: string) => void }) {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 300);

  useEffect(() => {
    onSearch(debouncedQuery);
  }, [debouncedQuery, onSearch]);

  return (
    <input
      value={query}
      onChange={(event) => setQuery(event.target.value)}
      placeholder="Search snippets..."
    />
  );
}
$code$,
    'typescript', 'public', 'debounced-search-input'
  ),
  (
    'a0000000-0000-4000-8000-000000000004',
    '44444444-4444-4444-8444-444444444444',
    'useThrottle vs useDebounce',
    'Two tiny hooks, zero dependencies. Pick the right edge behavior.',
    $code$import { useDebouncedValue } from './useDebouncedValue';
import { useThrottle } from './useThrottle';

export function useSearchTuning(value: string) {
  // Leading edge: fires immediately, then cools down.
  const slow = useThrottle(value, 100);

  // Trailing edge: only fires after typing stops.
  const fast = useDebouncedValue(value, 300);

  return { slow, fast };
}
$code$,
    'typescript', 'public', 'use-throttle-vs-use-debounce'
  ),
  (
    'a0000000-0000-4000-8000-000000000005',
    '11111111-1111-4111-8111-111111111111',
    'Go retry with backoff',
    'Retry an operation with exponential backoff and context cancellation.',
    $code$package retry

import (
	"context"
	"math"
	"time"
)

func Do(ctx context.Context, attempts int, fn func() error) error {
	var err error
	for i := 0; i < attempts; i++ {
		if err = fn(); err == nil {
			return nil
		}
		delay := time.Duration(math.Pow(2, float64(i))) * 100 * time.Millisecond
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-time.After(delay):
		}
	}
	return err
}
$code$,
    'go', 'public', 'go-retry-with-backoff'
  ),
  (
    'a0000000-0000-4000-8000-000000000006',
    '11111111-1111-4111-8111-111111111111',
    'SQL cursor pagination',
    'Stable keyset pagination for a public snippet feed.',
    $code$SELECT id, title, language, created_at
FROM snippets
WHERE visibility = 'public'
  AND (created_at, id) < ($1, $2)
ORDER BY created_at DESC, id DESC
LIMIT 20;
$code$,
    'sql', 'public', 'sql-cursor-pagination'
  ),
  (
    'a0000000-0000-4000-8000-000000000007',
    '33333333-3333-4333-8333-333333333333',
    'Python retry decorator',
    'A small decorator with exponential backoff for flaky I/O.',
    $code$import functools
import time

def retry(attempts: int = 3, delay: float = 0.2):
    def decorator(fn):
        @functools.wraps(fn)
        def wrapper(*args, **kwargs):
            last_error = None
            for attempt in range(attempts):
                try:
                    return fn(*args, **kwargs)
                except Exception as error:
                    last_error = error
                    time.sleep(delay * (2 ** attempt))
            raise last_error
        return wrapper
    return decorator
$code$,
    'python', 'public', 'python-retry-decorator'
  ),
  (
    'a0000000-0000-4000-8000-000000000008',
    '11111111-1111-4111-8111-111111111111',
    'Release checklist',
    'Private helper that runs the release checks and tags the build.',
    $code$#!/usr/bin/env sh
set -eu

pnpm --filter web build
go test ./...
go vet ./...

git tag -a "v$(date +%Y.%m.%d)" -m "release"
git push --follow-tags
$code$,
    'shell', 'private', 'release-checklist'
  )
ON CONFLICT DO NOTHING;

INSERT INTO tags (name) VALUES
  ('react'), ('hooks'), ('ssr'), ('typescript'),
  ('async'), ('forms'), ('fetch'), ('performance'),
  ('go'), ('backend'), ('sql'), ('postgres'),
  ('python'), ('utils'), ('devops'), ('shell')
ON CONFLICT (name) DO NOTHING;

INSERT INTO snippet_tags (snippet_id, tag_id)
SELECT s.id, t.id
FROM snippets s
JOIN tags t ON t.name IN ('react', 'hooks', 'ssr')
WHERE s.slug = 'use-debounced-value'
ON CONFLICT DO NOTHING;

INSERT INTO snippet_tags (snippet_id, tag_id)
SELECT s.id, t.id
FROM snippets s
JOIN tags t ON t.name IN ('react', 'hooks', 'async')
WHERE s.slug = 'use-debounced-callback'
ON CONFLICT DO NOTHING;

INSERT INTO snippet_tags (snippet_id, tag_id)
SELECT s.id, t.id
FROM snippets s
JOIN tags t ON t.name IN ('react', 'forms', 'fetch')
WHERE s.slug = 'debounced-search-input'
ON CONFLICT DO NOTHING;

INSERT INTO snippet_tags (snippet_id, tag_id)
SELECT s.id, t.id
FROM snippets s
JOIN tags t ON t.name IN ('react', 'performance')
WHERE s.slug = 'use-throttle-vs-use-debounce'
ON CONFLICT DO NOTHING;

INSERT INTO snippet_tags (snippet_id, tag_id)
SELECT s.id, t.id
FROM snippets s
JOIN tags t ON t.name IN ('go', 'backend')
WHERE s.slug = 'go-retry-with-backoff'
ON CONFLICT DO NOTHING;

INSERT INTO snippet_tags (snippet_id, tag_id)
SELECT s.id, t.id
FROM snippets s
JOIN tags t ON t.name IN ('sql', 'postgres')
WHERE s.slug = 'sql-cursor-pagination'
ON CONFLICT DO NOTHING;

INSERT INTO snippet_tags (snippet_id, tag_id)
SELECT s.id, t.id
FROM snippets s
JOIN tags t ON t.name IN ('python', 'utils')
WHERE s.slug = 'python-retry-decorator'
ON CONFLICT DO NOTHING;

INSERT INTO snippet_tags (snippet_id, tag_id)
SELECT s.id, t.id
FROM snippets s
JOIN tags t ON t.name IN ('devops', 'shell')
WHERE s.slug = 'release-checklist'
ON CONFLICT DO NOTHING;

INSERT INTO stars (user_id, snippet_id)
SELECT u.id, s.id
FROM users u
JOIN snippets s ON s.slug IN (
  'use-debounced-value',
  'use-debounced-callback',
  'use-throttle-vs-use-debounce',
  'go-retry-with-backoff'
)
WHERE u.username IN ('alexr', 'priya', 'mira', 'jonas')
ON CONFLICT DO NOTHING;

INSERT INTO share_links (id, snippet_id, token, expires_at)
SELECT
  'd0000000-0000-4000-8000-000000000001',
  s.id,
  'demo_share_token_for_release_checklist_2026',
  now() + interval '30 days'
FROM snippets s
WHERE s.slug = 'release-checklist'
ON CONFLICT (token) DO UPDATE SET expires_at = EXCLUDED.expires_at;

COMMIT;

SELECT 'users' AS table_name, count(*)::int AS rows FROM users
UNION ALL SELECT 'snippets', count(*)::int FROM snippets
UNION ALL SELECT 'tags', count(*)::int FROM tags
UNION ALL SELECT 'snippet_tags', count(*)::int FROM snippet_tags
UNION ALL SELECT 'stars', count(*)::int FROM stars
UNION ALL SELECT 'share_links', count(*)::int FROM share_links;
