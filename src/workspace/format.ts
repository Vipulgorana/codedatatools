/** Display formatting (TOOLS.md §5.1 M10): exact bytes below 1 MiB, KiB/MiB (1024-based) above. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${bytes.toLocaleString('en-US')} B`;
  const mib = bytes / (1024 * 1024);
  return mib >= 1 ? `${mib.toFixed(mib >= 10 ? 1 : 2)} MiB` : `${(bytes / 1024).toFixed(1)} KiB`;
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
