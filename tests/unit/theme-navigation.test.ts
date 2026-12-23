import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  applyPref,
  nextPref,
  parsePref,
  readPref,
  toggleLabel,
  writePref,
  type StorageLike,
} from '../../src/lib/theme';
import { buildNavigation } from '../../src/layout/navigation';
import { registry } from '../../src/registry';
import { draft, reg, tool } from '../registry/fixtures';

function memoryStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}
const throwing: StorageLike = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
  removeItem: () => {
    throw new Error('blocked');
  },
};

describe('theme preference', () => {
  it('parses only known values, defaulting to system', () => {
    expect(parsePref('dark')).toBe('dark');
    expect(parsePref('light')).toBe('light');
    for (const v of [null, undefined, 'system', 'DARK', '', 42])
      expect(parsePref(v)).toBe('system');
  });

  it('cycles system → light → dark → system with descriptive labels', () => {
    expect([nextPref('system'), nextPref('light'), nextPref('dark')]).toEqual([
      'light',
      'dark',
      'system',
    ]);
    expect(toggleLabel('system')).toBe('Color theme: System. Switch to Light');
  });

  it('persists explicit choices and clears the key for system', () => {
    const s = memoryStorage();
    expect(writePref(s, 'dark')).toBe(true);
    expect(s.data.get('cdt:theme')).toBe('dark');
    expect(readPref(s)).toBe('dark');
    writePref(s, 'system');
    expect(s.data.size).toBe(0);
  });

  it('degrades gracefully when storage throws or is missing', () => {
    expect(readPref(throwing)).toBe('system');
    expect(writePref(throwing, 'dark')).toBe(false);
    expect(readPref(undefined)).toBe('system');
    expect(writePref(undefined, 'light')).toBe(false);
  });

  it('applies classes and the icon attribute to the root element', () => {
    const classes = new Set<string>(['js', 'dark']);
    const attrs: Record<string, string> = {};
    const root = {
      classList: {
        add: (c: string) => void classes.add(c),
        remove: (...cs: string[]) => cs.forEach((c) => classes.delete(c)),
      } as unknown as DOMTokenList,
      setAttribute: (n: string, v: string) => void (attrs[n] = v),
    };
    applyPref(root, 'light');
    expect([...classes].sort()).toEqual(['js', 'light']);
    applyPref(root, 'system');
    expect([...classes]).toEqual(['js']);
    expect(attrs['data-theme-pref']).toBe('system');
  });

  it('public/theme-init.js uses the same key and accepted values as src/lib/theme.ts', () => {
    const init = readFileSync('public/theme-init.js', 'utf8');
    expect(init).toContain("'cdt:theme'");
    expect(init).toMatch(/stored === 'light' \|\| stored === 'dark'/);
    expect(init).toContain("setAttribute('data-theme-pref'");
  });
});

describe('navigation model', () => {
  it('real catalogue: only published tools, categories and guides appear in nav/footer', () => {
    const nav = buildNavigation(registry, { guidesPublished: 2 });
    expect(nav.primary).toEqual([
      { label: 'All Tools', href: '/tools' },
      { label: 'Guides', href: '/guides' },
    ]);
    expect(nav.footer.map((c) => c.heading)).toEqual([
      'Featured Tools',
      'Categories',
      'Resources',
      'Legal',
    ]);
  });

  it('lists only published featured tools and categories with published members', () => {
    const r = reg([
      tool('a-tool', { featured: true }),
      tool('b-tool', { featured: false, primaryCategory: 'cat-b' }),
      draft('c-tool', { featured: true, primaryCategory: 'cat-empty' }),
    ]);
    const nav = buildNavigation(r, { guidesPublished: 2 });
    expect(nav.primary.map((l) => l.href)).toEqual(['/tools', '/guides']);
    const byHeading = Object.fromEntries(
      nav.footer.map((c) => [c.heading, c.links.map((l) => l.href)]),
    );
    expect(byHeading['Featured Tools']).toEqual(['/a-tool']);
    expect(byHeading['Categories']).toEqual(['/cat-a', '/cat-b']);
    expect(byHeading['Resources']).toEqual(['/tools', '/guides', '/about', '/contact']);
    expect(byHeading['Legal']).toEqual(['/privacy', '/terms', '/licenses']);
  });
});
