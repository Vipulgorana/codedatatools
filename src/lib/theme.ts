/**
 * Theme preference (ADR-064). Light is the default, whatever the device setting; storage key
 * `cdt:theme` holds "dark" once a visitor switches. public/theme-init.js applies the stored value
 * before first paint; this module powers the toggle.
 */
export type ThemePref = 'light' | 'dark';
export const THEME_KEY = 'cdt:theme';

export function parsePref(value: unknown): ThemePref {
  return value === 'dark' ? 'dark' : 'light';
}

export function nextPref(current: ThemePref): ThemePref {
  return current === 'dark' ? 'light' : 'dark';
}

export const PREF_LABEL: Record<ThemePref, string> = {
  light: 'Light',
  dark: 'Dark',
};

/** Accessible name describing the current state and what activation does. */
export function toggleLabel(current: ThemePref): string {
  return `Color theme: ${PREF_LABEL[current]}. Switch to ${PREF_LABEL[nextPref(current)]}`;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function readPref(storage: StorageLike | undefined): ThemePref {
  try {
    return parsePref(storage?.getItem(THEME_KEY));
  } catch {
    return 'light';
  }
}

/** Persists the preference; returns false when storage is unavailable (theme still applies). */
export function writePref(storage: StorageLike | undefined, pref: ThemePref): boolean {
  try {
    if (!storage) return false;
    if (pref === 'light') storage.removeItem(THEME_KEY);
    else storage.setItem(THEME_KEY, pref);
    return true;
  } catch {
    return false;
  }
}

/** Applies a preference to <html>: class for dark, attribute for icon state. */
export function applyPref(
  root: { classList: DOMTokenList; setAttribute(n: string, v: string): void },
  pref: ThemePref,
): void {
  root.classList.toggle('dark', pref === 'dark');
  root.setAttribute('data-theme-pref', pref);
}

/** `media` value for one theme-color tag, so the phone's browser bar follows the chosen theme. */
export function themeColorMedia(scheme: string, pref: ThemePref): string {
  return scheme === pref ? 'all' : 'not all';
}

export function applyThemeColor(doc: Document, pref: ThemePref): void {
  for (const meta of doc.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'))
    meta.media = themeColorMedia(meta.dataset.scheme ?? '', pref);
}
