/**
 * Google Analytics settings (ADR-066). The measurement ID is public: it appears in every request.
 * While it is the placeholder, no page can load analytics or show the banner, and the production
 * deploy stops (deploy.yml).
 */
export const GA_MEASUREMENT_ID: string = 'G-XXXXXXXXXX';

/**
 * Tool pages that never load a script of another company. `public/_headers` blocks it there as well.
 * HTML Viewer and Markdown Viewer show pages and links that a visitor pasted; the others handle
 * credentials.
 */
export const NO_ANALYTICS_TOOL_IDS: readonly string[] = [
  'html-viewer',
  'jwt-decoder',
  'markdown-viewer',
  'password-generator',
  'random-string-generator',
];

export function isMeasurementId(id: string): boolean {
  return /^G-[A-Z0-9]{6,}$/.test(id) && !/^G-X+$/.test(id);
}
