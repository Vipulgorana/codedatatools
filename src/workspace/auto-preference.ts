/**
 * "Update as you type" (ADR-080): on until the visitor turns it off. The choice is kept for each
 * tool under `cdt:ws:<tool id>`, the key that the Privacy Policy names.
 */
export function readAuto(key: string, fallback = true): boolean {
  try {
    const saved = localStorage.getItem(key);
    return saved === null ? fallback : saved === 'true';
  } catch {
    return fallback;
  }
}
