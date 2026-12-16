import { describe, expect, it } from 'vitest';
import {
  clearFavorites,
  clearRecent,
  FAVORITES_KEY,
  FAVORITES_LIMIT,
  readDirectoryView,
  readFavorites,
  readRecent,
  RECENT_KEY,
  RECENT_LIMIT,
  recordVisit,
  relativeTime,
  toggleFavorite,
  writeDirectoryView,
} from '../../src/lib/prefs';
import type { StorageLike } from '../../src/lib/theme';

function mem(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const s: StorageLike & { data: Map<string, string> } = {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
  return s;
}
const quotaFull: StorageLike = {
  getItem: () => null,
  setItem: () => {
    throw new DOMException('full', 'QuotaExceededError');
  },
  removeItem: () => undefined,
};

describe('favorites', () => {
  it('toggles, persists versioned IDs only, keeps order and uniqueness', () => {
    const s = mem();
    expect(toggleFavorite(s, 'json-minifier')).toMatchObject({ favorite: true, persisted: true });
    toggleFavorite(s, 'jwt-decoder');
    expect(JSON.parse(s.data.get(FAVORITES_KEY) ?? '')).toEqual({
      v: 1,
      ids: ['json-minifier', 'jwt-decoder'],
    });
    expect(toggleFavorite(s, 'json-minifier')).toMatchObject({
      favorite: false,
      ids: ['jwt-decoder'],
    });
  });

  it('filters by the set of published IDs (drafts/obsolete IDs never shown)', () => {
    const s = mem({
      [FAVORITES_KEY]: JSON.stringify({
        v: 1,
        ids: ['json-minifier', 'old-tool', 'json-minifier'],
      }),
    });
    expect(readFavorites(s, new Set(['json-minifier']))).toEqual(['json-minifier']);
  });

  it('survives corrupt, foreign-version and hostile data', () => {
    for (const raw of [
      '{',
      '[]',
      '{"v":2,"ids":["a"]}',
      '{"v":1,"ids":"x"}',
      '{"v":1,"ids":[1,null,"<script>",{"a":1}]}',
      'null',
    ])
      expect(readFavorites(mem({ [FAVORITES_KEY]: raw })), raw).toEqual([]);
    expect(toggleFavorite(mem(), '../etc')).toMatchObject({ persisted: false });
  });

  it('caps the list and reports quota failures without throwing', () => {
    const s = mem();
    for (let i = 0; i < FAVORITES_LIMIT + 5; i++) toggleFavorite(s, `tool-${i}`);
    expect(readFavorites(s)).toHaveLength(FAVORITES_LIMIT);
    expect(toggleFavorite(quotaFull, 'json-minifier')).toMatchObject({ persisted: false });
    expect(readFavorites(undefined)).toEqual([]);
  });

  it('can be cleared', () => {
    const s = mem();
    toggleFavorite(s, 'json-minifier');
    expect(clearFavorites(s)).toBe(true);
    expect(readFavorites(s)).toEqual([]);
  });
});

describe('recently used', () => {
  it('records visits most-recent-first, deduplicated, limited', () => {
    const s = mem();
    recordVisit(s, 'a-tool', 1000);
    recordVisit(s, 'b-tool', 2000);
    recordVisit(s, 'a-tool', 3000);
    expect(readRecent(s).map((i) => i.id)).toEqual(['a-tool', 'b-tool']);
    for (let i = 0; i < RECENT_LIMIT + 3; i++) recordVisit(s, `t-${i}`, 4000 + i);
    expect(readRecent(s)).toHaveLength(RECENT_LIMIT);
    expect(readRecent(s)[0]?.id).toBe(`t-${RECENT_LIMIT + 2}`);
  });

  it('drops invalid entries and unpublished IDs; tolerates corrupt data', () => {
    const s = mem({
      [RECENT_KEY]: JSON.stringify({
        v: 1,
        items: [
          { id: 'a-tool', t: 5 },
          { id: 'gone', t: 9 },
          { id: 'b-tool', t: 'x' },
          7,
          { id: 'a-tool', t: 1 },
        ],
      }),
    });
    expect(readRecent(s, new Set(['a-tool']))).toEqual([{ id: 'a-tool', t: 5 }]);
    expect(readRecent(mem({ [RECENT_KEY]: 'not json' }))).toEqual([]);
    expect(recordVisit(quotaFull, 'a-tool', 1)).toMatchObject({ persisted: false });
  });

  it('clears and formats real relative times', () => {
    const s = mem();
    recordVisit(s, 'a-tool', 0);
    expect(clearRecent(s)).toBe(true);
    expect(readRecent(s)).toEqual([]);
    expect([
      relativeTime(0, 30_000),
      relativeTime(0, 120_000),
      relativeTime(0, 7_200_000),
      relativeTime(0, 172_800_000),
    ]).toEqual(['now', '2m', '2h', '2d']);
  });
});

describe('directory view preference', () => {
  it('defaults to grid and persists list', () => {
    const s = mem();
    expect(readDirectoryView(s)).toBe('grid');
    writeDirectoryView(s, 'list');
    expect(readDirectoryView(s)).toBe('list');
    expect(readDirectoryView(mem({ 'cdt:directory': '{"v":1,"view":"table"}' }))).toBe('grid');
  });
});
