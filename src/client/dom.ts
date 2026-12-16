/**
 * Tiny DOM helpers for client modules. Text is always set via textContent / text nodes — never
 * innerHTML (AGENTS R9) — so user-typed queries and stored IDs can't inject markup.
 */
import { highlightRanges } from '../lib/search';
import type { StorageLike } from '../lib/theme';
import { PREF_KEYS, PREFS_EVENT } from '../lib/prefs';

type Attrs = Record<string, string | boolean | undefined>;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: (Node | string | null | undefined | false)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children) if (c) node.append(c);
  return node;
}

const SVG = 'http://www.w3.org/2000/svg';
export function iconNode(pathData: string | undefined, viewBox: string, size = 20): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', 'shrink-0');
  if (pathData) {
    const p = document.createElementNS(SVG, 'path');
    p.setAttribute('d', pathData);
    svg.append(p);
  }
  return svg;
}

/** Text with <mark> around query-matching word prefixes, built from text nodes. */
export function highlighted(text: string, query: string): DocumentFragment {
  const frag = document.createDocumentFragment();
  let pos = 0;
  for (const [start, end] of highlightRanges(text, query)) {
    if (start > pos) frag.append(text.slice(pos, start));
    frag.append(el('mark', { class: 'cdt-mark' }, text.slice(start, end)));
    pos = end;
  }
  frag.append(text.slice(pos));
  return frag;
}

export function storage(): StorageLike | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** Notify this tab after a preference write (other tabs get the native `storage` event). */
export function notifyPrefsChanged(): void {
  window.dispatchEvent(new CustomEvent(PREFS_EVENT));
}

export function onPrefsChanged(cb: () => void): void {
  window.addEventListener(PREFS_EVENT, cb);
  window.addEventListener('storage', (e) => {
    if (e.key === null || (PREF_KEYS as readonly string[]).includes(e.key)) cb();
  });
}
