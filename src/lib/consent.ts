/**
 * Analytics consent (ADR-066). Pure: no DOM, so the rules can be unit-tested.
 *
 *   cdt:consent  {"v":1,"analytics":true|false,"t":1766400000000}
 *
 * A no stays until the visitor changes it. A yes that is from the future or older than CONSENT_DAYS,
 * and anything malformed, counts as no answer.
 */
import type { StorageLike } from './theme';

export const CONSENT_KEY = 'cdt:consent';
/** A yes ends after this time, and so do the analytics cookies. */
export const CONSENT_DAYS = 180;
const DAY_MS = 86_400_000;

export function readConsent(storage: StorageLike | undefined, now: number): boolean | undefined {
  try {
    const data = JSON.parse(storage?.getItem(CONSENT_KEY) ?? 'null') as unknown;
    if (typeof data !== 'object' || data === null) return undefined;
    const { v, analytics, t } = data as Record<string, unknown>;
    if (v !== 1 || typeof analytics !== 'boolean' || typeof t !== 'number') return undefined;
    if (!analytics) return false;
    return t <= now && now - t < CONSENT_DAYS * DAY_MS ? true : undefined;
  } catch {
    return undefined;
  }
}

/** Returns false when the choice could not be saved; it then holds for the open page only. */
export function writeConsent(
  storage: StorageLike | undefined,
  analytics: boolean,
  now: number,
): boolean {
  try {
    if (!storage) return false;
    storage.setItem(CONSENT_KEY, JSON.stringify({ v: 1, analytics, t: now }));
    return true;
  } catch {
    return false;
  }
}

const CAMPAIGN = ['utm_source', 'utm_medium', 'utm_campaign'];

/**
 * The address reported to analytics: the canonical one plus campaign labels. Everything else in the
 * query and the fragment is dropped, because a link to this site can carry anything there.
 */
export function reportedLocation(canonical: string, search: string): string {
  const given = new URLSearchParams(search);
  const kept = new URLSearchParams();
  for (const key of CAMPAIGN) {
    const value = given.get(key);
    if (value && /^[\w.-]{1,60}$/.test(value)) kept.set(key, value);
  }
  return kept.size ? `${canonical}?${kept}` : canonical;
}

/** The previous page without its query and fragment; for other sites only the host. */
export function reportedReferrer(referrer: string, ownOrigin: string): string {
  try {
    const url = new URL(referrer);
    if (!/^https?:$/.test(url.protocol)) return '';
    return url.origin === ownOrigin ? url.origin + url.pathname : `${url.origin}/`;
  } catch {
    return '';
  }
}
