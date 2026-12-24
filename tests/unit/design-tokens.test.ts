import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Contrast verification computed from the real token file (WCAG 2.x relative luminance).
 * Every pairing the components use is listed; adding a pairing in a component means adding it here.
 */
const css = readFileSync('src/styles/global.css', 'utf8');
const HEX = '(#[0-9a-f]{6})';

function token(name: string): { light: string; dark: string } {
  const pattern = new RegExp(
    `--cdt-${name}:\\s*light-dark\\(\\s*${HEX}\\s*,\\s*${HEX}\\s*\\)`,
    'i',
  );
  const m = css.match(pattern);
  const light = m?.[1];
  const dark = m?.[2];
  if (!light || !dark) throw new Error(`token --cdt-${name} not found as light-dark(#hex, #hex)`);
  return { light, dark };
}

function channel(hex: string, i: number): number {
  const c = parseInt(hex.slice(i, i + 2), 16) / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
function luminance(hex: string): number {
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
}
function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const TEXT = 4.5;
const NON_TEXT = 3;
const surfaces = ['surface', 'surface-secondary', 'surface-muted'];

// [foreground, backgrounds[], minimum ratio]
const pairs: [string, string[], number][] = [
  ['on-surface', [...surfaces, 'editor'], TEXT],
  ['on-surface-secondary', surfaces, TEXT],
  ['on-surface-muted', surfaces, TEXT],
  ['on-editor', ['editor'], TEXT],
  ['primary', ['surface', 'surface-secondary'], TEXT], // links
  ['on-primary', ['primary', 'primary-hover'], TEXT],
  ['on-primary-container', ['primary-container'], TEXT],
  ['success-fg', surfaces, TEXT],
  ['error-fg', surfaces, TEXT],
  ['warning-fg', surfaces, TEXT],
  ['on-success-container', ['success-container'], TEXT],
  ['on-error-container', ['error-container'], TEXT],
  ['on-warning-container', ['warning-container'], TEXT],
  ['border-input', [...surfaces, 'editor'], NON_TEXT], // WCAG 1.4.11 form boundaries
  ['primary', [...surfaces, 'editor'], NON_TEXT], // focus ring
  ...(['hl-property', 'hl-string', 'hl-number', 'hl-atom', 'hl-punct'] as const).map(
    (n): [string, string[], number] => [n, ['editor', 'surface-secondary'], TEXT], // editor syntax colours
  ),
];

describe('design token contrast (WCAG 2.2 AA)', () => {
  for (const [fg, bgs, min] of pairs) {
    for (const bg of bgs) {
      for (const scheme of ['light', 'dark'] as const) {
        it(`${scheme}: ${fg} on ${bg} ≥ ${min}:1`, () => {
          const ratio = contrast(token(fg)[scheme], token(bg)[scheme]);
          expect(ratio, `${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(min);
        });
      }
    }
  }

  it('decorative borders stay as approved (< 3:1) and are therefore not used for form controls', () => {
    expect(contrast(token('border').light, token('surface').light)).toBeLessThan(NON_TEXT);
  });

  it('every themed --cdt colour token is exposed as a Tailwind --color-* utility', () => {
    const defined = [...css.matchAll(/--cdt-([a-z-]+):\s*light-dark/g)].flatMap((m) =>
      m[1] ? [m[1]] : [],
    );
    const internal = new Set(['logo-tile', 'logo-center', 'shadow-overlay']);
    // hl-* are consumed by the editor theme via var(), not as Tailwind colour utilities.
    for (const n of defined) if (n.startsWith('hl-')) internal.add(n);
    expect(defined.length).toBeGreaterThan(20);
    for (const name of defined.filter((n) => !internal.has(n))) {
      expect(css, name).toContain(`--color-${name}: var(--cdt-${name})`);
    }
  });
});

describe('light-dark() fallback (browsers without support)', () => {
  it('declares every themed token with its exact light value', () => {
    const block =
      css.match(/@supports not \(color: light-dark\(#000, #fff\)\) \{([\s\S]*?)\n\}/)?.[1] ?? '';
    const themed = [...css.matchAll(/--cdt-([a-z-]+):\s*light-dark\(\s*(#[0-9a-f]{6})/gi)];
    expect(themed.length).toBeGreaterThan(20);
    for (const [, name, light] of themed) {
      expect(block, `--cdt-${name}`).toContain(`--cdt-${name}: ${light};`);
    }
  });
});

describe('Tailwind naming collisions', () => {
  it('no sizing utility uses a spacing token name (max-w-2xl would resolve to 32px spacing)', async () => {
    const { readdirSync, statSync } = await import('node:fs');
    const { join } = await import('node:path');
    const hits: string[] = [];
    (function walk(dir: string) {
      for (const n of readdirSync(dir)) {
        const p = join(dir, n);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(astro|tsx|ts)$/.test(n)) {
          const m = readFileSync(p, 'utf8').match(
            /\b(?:max-w|min-w|w|max-h|min-h|h|size)-(?:xs|sm|md|lg|xl|2xl|3xl|4xl)\b/g,
          );
          if (m) hits.push(`${p}: ${m.join(', ')}`);
        }
      }
    })('src');
    expect(hits).toEqual([]);
  });
});
