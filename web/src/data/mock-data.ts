import type { Snippet, Tag, User } from '@/types'

export const currentUser: User = {
  id: 'u_alex',
  name: 'Alex Rivera',
  username: 'alexr',
  avatarFrom: '#7A7DF3',
  avatarTo: '#6366F1',
  bio: 'Building small tools for developers. Mostly TypeScript and Go.',
}

export const users: Record<string, User> = {
  alex: currentUser,
  priya: {
    id: 'u_priya',
    name: 'Priya Nair',
    username: 'priyanair',
    avatarFrom: '#EF63A8',
    avatarTo: '#EC4899',
    bio: 'Frontend engineer. Hooks, forms and accessibility.',
  },
  mira: {
    id: 'u_mira',
    name: 'Mira Chen',
    username: 'mirachen',
    avatarFrom: '#F7AD30',
    avatarTo: '#F59E0B',
    bio: 'Full-stack developer who likes boring, reliable code.',
  },
  jonas: {
    id: 'u_jonas',
    name: 'Jonas Weber',
    username: 'jonasweber',
    avatarFrom: '#34C494',
    avatarTo: '#10B981',
    bio: 'Performance, Rust and systems programming.',
  },
  sofia: {
    id: 'u_sofia',
    name: 'Sofia Rossi',
    username: 'sofiarossi',
    avatarFrom: '#9C74F7',
    avatarTo: '#8B5CF6',
    bio: 'TypeScript tooling and developer experience.',
  },
  tom: {
    id: 'u_tom',
    name: 'Tom Park',
    username: 'tompark',
    avatarFrom: '#2BC1DA',
    avatarTo: '#06B6D4',
    bio: 'Platform engineer. Shell scripts and containers.',
  },
}

export const tags: Tag[] = [
  { name: 'postgres', count: 124 },
  { name: 'react', count: 318 },
  { name: 'typescript', count: 402 },
  { name: 'hooks', count: 186 },
  { name: 'algorithms', count: 97 },
  { name: 'devops', count: 64 },
  { name: 'javascript', count: 355 },
  { name: 'go', count: 164 },
  { name: 'python', count: 139 },
  { name: 'sql', count: 121 },
  { name: 'rust', count: 87 },
  { name: 'async', count: 142 },
  { name: 'forms', count: 71 },
  { name: 'performance', count: 58 },
  { name: 'ssr', count: 44 },
  { name: 'state', count: 96 },
  { name: 'utils', count: 88 },
  { name: 'fetch', count: 63 },
  { name: 'http', count: 52 },
  { name: 'backend', count: 77 },
  { name: 'docker', count: 46 },
]

export const mockSnippets: Snippet[] = [
  {
    id: 'sn_01',
    slug: 'use-debounced-value',
    title: 'useDebouncedValue',
    description: 'A tiny, SSR-safe React hook that returns a debounced copy of a value. Cancels pending timers and avoids stale closures.',
    language: 'typescript',
    visibility: 'public',
    tags: ['react', 'hooks', 'ssr'],
    author: users.alex,
    createdAt: '2026-11-12T09:00:00Z',
    updatedAt: '2026-11-29T14:20:00Z',
    stars: 342,
    starredByMe: true,
    code: `import { useEffect, useState } from 'react';

/**
 * Returns a debounced copy of a value.
 * Safe to use during SSR: no window access.
 * Cancels the pending timer on every change.
 * @param value - value to debounce
 */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);

    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}
`,
  },
  {
    id: 'sn_02',
    slug: 'use-debounced-callback',
    title: 'useDebouncedCallback',
    description: 'Debounce a callback without stale closures or memory leaks.',
    language: 'typescript',
    visibility: 'public',
    tags: ['react', 'hooks', 'async'],
    author: users.priya,
    createdAt: '2026-10-28T11:30:00Z',
    updatedAt: '2026-11-26T09:10:00Z',
    stars: 218,
    starredByMe: false,
    code: `import { useCallback, useEffect, useRef } from 'react';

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
`,
  },
  {
    id: 'sn_03',
    slug: 'debounced-search-input',
    title: 'Debounced search input',
    description: 'A controlled input with a 300 ms debounce and URL-friendly state.',
    language: 'typescript',
    visibility: 'public',
    tags: ['react', 'forms', 'fetch'],
    author: users.mira,
    createdAt: '2026-10-20T15:00:00Z',
    updatedAt: '2026-11-24T18:40:00Z',
    stars: 164,
    starredByMe: false,
    code: `import { useEffect, useState } from 'react';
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
`,
  },
  {
    id: 'sn_04',
    slug: 'use-throttle-vs-use-debounce',
    title: 'useThrottle vs useDebounce',
    description: 'Two tiny hooks, zero dependencies. Pick the right edge behavior.',
    language: 'typescript',
    visibility: 'public',
    tags: ['react', 'performance'],
    author: users.jonas,
    createdAt: '2026-10-15T08:20:00Z',
    updatedAt: '2026-11-28T11:05:00Z',
    stars: 506,
    starredByMe: true,
    code: `import { useDebouncedValue } from './useDebouncedValue';
import { useThrottle } from './useThrottle';

export function useSearchTuning(value: string) {
  // Leading edge: fires immediately, then cools down.
  const slow = useThrottle(value, 100);

  // Trailing edge: only fires after typing stops.
  const fast = useDebouncedValue(value, 300);

  return { slow, fast };
}
`,
  },
  {
    id: 'sn_05',
    slug: 'use-debounced-state',
    title: 'useDebouncedState',
    description: 'Controlled input state with instant and deferred values.',
    language: 'typescript',
    visibility: 'public',
    tags: ['react', 'forms', 'state'],
    author: users.sofia,
    createdAt: '2026-10-08T13:10:00Z',
    updatedAt: '2026-11-17T08:30:00Z',
    stars: 91,
    starredByMe: true,
    code: `import { useState } from 'react';
import { useDebouncedValue } from './useDebouncedValue';

export function useDebouncedState<T>(initialValue: T, delay = 300) {
  const [value, setValue] = useState(initialValue);
  const deferred = useDebouncedValue(value, delay);

  return { value, deferred, setValue };
}
`,
  },
  {
    id: 'sn_06',
    slug: 'debounce-with-leading-edge',
    title: 'Debounce with leading edge',
    description: 'Invoke immediately, then cool down for N milliseconds.',
    language: 'typescript',
    visibility: 'public',
    tags: ['react', 'utils'],
    author: users.tom,
    createdAt: '2026-09-29T10:00:00Z',
    updatedAt: '2026-11-27T16:15:00Z',
    stars: 133,
    starredByMe: false,
    code: `export function debounce<T extends unknown[]>(
  callback: (...args: T) => void,
  delay = 300,
  leading = false,
) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let invoked = false;

  return (...args: T) => {
    if (leading && !invoked) {
      callback(...args);
      invoked = true;
    }
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      invoked = false;
      if (!leading) callback(...args);
    }, delay);
  };
}
`,
  },
  {
    id: 'sn_07',
    slug: 'use-debounced-effect',
    title: 'useDebouncedEffect',
    description: 'Run an effect after dependencies settle, not on every keystroke.',
    language: 'typescript',
    visibility: 'public',
    tags: ['react', 'hooks'],
    author: users.alex,
    createdAt: '2026-11-03T07:00:00Z',
    updatedAt: '2026-11-30T07:45:00Z',
    stars: 77,
    starredByMe: false,
    code: `import { useEffect } from 'react';
import { useDebouncedCallback } from './useDebouncedCallback';

export function useDebouncedEffect(
  effect: () => void,
  deps: unknown[],
  delay = 300,
) {
  const run = useDebouncedCallback(effect, delay);

  useEffect(() => {
    run();
  }, deps);
}
`,
  },
  {
    id: 'sn_08',
    slug: 'debounced-fetch-abort-controller',
    title: 'Debounced fetch with AbortController',
    description: 'Cancelable requests with a debounce and no race conditions.',
    language: 'typescript',
    visibility: 'public',
    tags: ['react', 'fetch', 'async'],
    author: users.priya,
    createdAt: '2026-10-30T12:00:00Z',
    updatedAt: '2026-11-25T13:25:00Z',
    stars: 202,
    starredByMe: false,
    code: `import { useEffect, useState } from 'react';

export function useDebouncedFetch(url: string, delay = 300) {
  const [data, setData] = useState<unknown>(null);

  useEffect(() => {
    const controller = new AbortController();
    const id = setTimeout(async () => {
      const response = await fetch(url, { signal: controller.signal });
      setData(await response.json());
    }, delay);

    return () => {
      clearTimeout(id);
      controller.abort();
    };
  }, [url, delay]);

  return data;
}
`,
  },
  {
    id: 'sn_09',
    slug: 'go-retry-with-backoff',
    title: 'Go retry with backoff',
    description: 'Retry an operation with exponential backoff and context cancellation.',
    language: 'go',
    visibility: 'public',
    tags: ['go', 'backend'],
    author: users.alex,
    createdAt: '2026-10-05T09:00:00Z',
    updatedAt: '2026-11-15T10:00:00Z',
    stars: 128,
    starredByMe: false,
    code: `package retry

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
`,
  },
  {
    id: 'sn_10',
    slug: 'python-retry-decorator',
    title: 'Python retry decorator',
    description: 'A small decorator with exponential backoff for flaky I/O.',
    language: 'python',
    visibility: 'public',
    tags: ['python', 'utils'],
    author: users.mira,
    createdAt: '2026-09-18T10:00:00Z',
    updatedAt: '2026-11-10T12:30:00Z',
    stars: 99,
    starredByMe: false,
    code: `import functools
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
`,
  },
  {
    id: 'sn_11',
    slug: 'sql-cursor-pagination',
    title: 'SQL cursor pagination',
    description: 'Stable keyset pagination for a public snippet feed.',
    language: 'sql',
    visibility: 'public',
    tags: ['sql', 'postgres'],
    author: users.alex,
    createdAt: '2026-09-10T11:00:00Z',
    updatedAt: '2026-11-01T09:00:00Z',
    stars: 64,
    starredByMe: false,
    code: `SELECT id, title, language, created_at
FROM snippets
WHERE visibility = 'public'
  AND (created_at, id) < ($1, $2)
ORDER BY created_at DESC, id DESC
LIMIT 20;
`,
  },
  {
    id: 'sn_12',
    slug: 'rust-debounce-timer',
    title: 'Rust debounce timer',
    description: 'A no-dependency debounce primitive built on std::time.',
    language: 'rust',
    visibility: 'public',
    tags: ['rust', 'async'],
    author: users.jonas,
    createdAt: '2026-09-01T12:00:00Z',
    updatedAt: '2026-10-20T15:45:00Z',
    stars: 58,
    starredByMe: false,
    code: `use std::time::{Duration, Instant};

pub struct Debounce {
    delay: Duration,
    last: Instant,
}

impl Debounce {
    pub fn new(delay: Duration) -> Self {
        Self { delay, last: Instant::now() - delay }
    }

    pub fn ready(&mut self) -> bool {
        if self.last.elapsed() >= self.delay {
            self.last = Instant::now();
            true
        } else {
            false
        }
    }
}
`,
  },
  {
    id: 'sn_13',
    slug: 'chi-request-id-middleware',
    title: 'Chi request ID middleware',
    description: 'Propagate a request ID through logs and downstream services.',
    language: 'go',
    visibility: 'public',
    tags: ['go', 'http'],
    author: users.alex,
    createdAt: '2026-09-22T08:00:00Z',
    updatedAt: '2026-11-18T11:20:00Z',
    stars: 76,
    starredByMe: false,
    code: `package middleware

import (
	"net/http"

	"github.com/go-chi/chi/v5/middleware"
)

func RequestID(next http.Handler) http.Handler {
	return middleware.RequestID(next)
}

func RequestLogger(next http.Handler) http.Handler {
	return middleware.Logger(next)
}
`,
  },
  {
    id: 'sn_14',
    slug: 'shell-healthcheck-retries',
    title: 'Shell healthcheck with retries',
    description: 'Wait for a service to become healthy before starting the app.',
    language: 'shell',
    visibility: 'public',
    tags: ['devops', 'docker'],
    author: users.tom,
    createdAt: '2026-09-05T09:30:00Z',
    updatedAt: '2026-11-12T08:10:00Z',
    stars: 54,
    starredByMe: false,
    code: `#!/usr/bin/env sh
set -eu

for attempt in 1 2 3; do
  if curl --fail --silent "$1/healthz" > /dev/null; then
    exit 0
  fi
  sleep "$attempt"
done

echo "service did not become healthy" >&2
exit 1
`,
  },
  {
    id: 'sn_15',
    slug: 'internal-result-helper',
    title: 'Internal Result helper',
    description: 'A tiny Result type used by our internal RPC clients.',
    language: 'typescript',
    visibility: 'private',
    tags: ['typescript', 'utils'],
    author: users.alex,
    createdAt: '2026-11-02T10:00:00Z',
    updatedAt: '2026-11-20T14:00:00Z',
    stars: 45,
    starredByMe: false,
    code: `export type Result<T, E = Error> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

export function err<E>(error: E): Result<never, E> {
  return { ok: false, error };
}
`,
  },
  {
    id: 'sn_16',
    slug: 'javascript-debounce-utility',
    title: 'JavaScript debounce utility',
    description: 'The classic 12-line debounce for plain browser scripts.',
    language: 'javascript',
    visibility: 'public',
    tags: ['javascript', 'utils'],
    author: users.sofia,
    createdAt: '2026-08-28T13:00:00Z',
    updatedAt: '2026-11-19T17:30:00Z',
    stars: 84,
    starredByMe: false,
    code: `export function debounce(fn, delay = 300) {
  let timer = null;

  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}
`,
  },
  {
    id: 'sn_17',
    slug: 'release-checklist-script',
    title: 'Release checklist script',
    description: 'Private helper that runs the release checks and tags the build.',
    language: 'shell',
    visibility: 'private',
    tags: ['devops', 'shell'],
    author: users.alex,
    createdAt: '2026-10-01T08:00:00Z',
    updatedAt: '2026-11-22T09:30:00Z',
    stars: 0,
    starredByMe: false,
    code: `#!/usr/bin/env sh
set -eu

pnpm --filter web build
go test ./...
go vet ./...

git tag -a "v$(date +%Y.%m.%d)" -m "release"
git push --follow-tags
`,
  },
]
