import type { ZipData } from '../../engines/csv-split';

/** The files inside the ZIP that the download button gives. */
export function ZipList({ data }: { data: ZipData }) {
  return (
    <div
      role="region"
      aria-label="Files in the ZIP"
      // Focusable so the keyboard can scroll it (WCAG 2.1.1).
      // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
      tabIndex={0}
      className="min-h-0 flex-1 overflow-auto"
    >
      <p className="mb-sm text-body-sm text-on-surface">
        {data.files.length === 1 ? 'One file' : `${data.files.length} files`} in the ZIP.
      </p>
      <ul className="font-mono text-mono-sm text-on-surface-secondary">
        {data.files.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
