/**
 * Google Analytics settings (ADR-066). The measurement ID is public: it appears in every request.
 * With the placeholder G-XXXXXXXXXX, no page can load analytics or show the banner, and the production
 * deploy stops (deploy.yml).
 */
export const GA_MEASUREMENT_ID: string = 'G-R97GMV93F2';

/**
 * Tool pages that never load a script of another company. `public/_headers` blocks it there as well.
 * HTML Viewer and Markdown Viewer show pages and links that a visitor pasted; the others handle
 * credentials.
 */
export const NO_ANALYTICS_TOOL_IDS: readonly string[] = [
  'bcrypt-generator',
  'html-viewer',
  'jwt-decoder',
  'jwt-encoder',
  'markdown-viewer',
  'password-generator',
  'password-strength-checker',
  'random-string-generator',
];

/**
 * Where visitors are asked before analytics starts (founder, 2026-12-24): the EEA, the UK and
 * Switzerland, with the territories that have their own country code and the same kind of rules.
 * Review this list when a consent law starts elsewhere, for example India's in May 2027.
 */
const ASK_FIRST = new Set(
  (
    'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE ' +
    'IS LI NO GB CH AX GF GP MF MQ RE YT SJ GG GI IM JE'
  ).split(' '),
);

/** `trace` is Cloudflare's /cdn-cgi/trace. Without a clear country the answer is yes. */
export function mustAskFirst(trace: string): boolean {
  const country = /^loc=([A-Z]{2})$/m.exec(trace)?.[1];
  return !country || country === 'XX' || ASK_FIRST.has(country);
}

export function isMeasurementId(id: string): boolean {
  return /^G-[A-Z0-9]{6,}$/.test(id) && !/^G-X+$/.test(id);
}
