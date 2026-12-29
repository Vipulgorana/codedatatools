/**
 * Display formatting (TOOLS.md §5.1 M10): exact bytes below 1 MB, then MB as disks, phones and
 * upload forms count them (1 MB = 1,000,000 bytes, ADR-120).
 */
export function formatBytes(bytes: number): string {
  if (bytes < 1_000_000) return `${bytes.toLocaleString('en-US')} B`;
  const mb = bytes / 1_000_000;
  return `${mb.toFixed(mb >= 10 ? 1 : 2).replace(/\.0+$/, '')} MB`;
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function formatDuration(ms: number): string {
  if (ms < 0.1) return '<0.1 ms';
  return ms < 10
    ? `${ms.toFixed(1)} ms`
    : ms < 1000
      ? `${Math.round(ms)} ms`
      : `${(ms / 1000).toFixed(2)} s`;
}
