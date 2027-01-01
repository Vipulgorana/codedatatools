import { useState } from 'react';
import { buttonClass } from '../../components/ui/variants';
import { copyToClipboard } from '../../workspace/deliver';
import { Icon } from './Icon';

export interface PartRow {
  label: string;
  value: string;
}

/** Labelled values with a Copy button each, as a second view of a result. */
export function PartsTable({ groups }: { groups: { title?: string; rows: readonly PartRow[] }[] }) {
  const [copied, setCopied] = useState('');
  async function copy(id: string, value: string) {
    try {
      await copyToClipboard(value);
      setCopied(id);
    } catch {
      setCopied('');
    }
  }
  return (
    <div className="flex flex-col divide-y divide-border bg-editor">
      {groups.map(({ title, rows }, g) => (
        <div key={title ?? g}>
          {title && (
            <h3 className="border-b border-border bg-surface-secondary px-md py-xs text-label-md text-on-surface">
              {title}
            </h3>
          )}
          <dl className="divide-y divide-border">
            {rows.map(({ label, value }, i) => {
              const id = `${g}-${i}`;
              return (
                <div
                  key={id}
                  className="flex flex-wrap items-center gap-x-md px-md py-xs"
                  data-part={label}
                >
                  <dt className="w-32 shrink-0 text-label-md wrap-anywhere text-on-surface-secondary">
                    {label}
                  </dt>
                  <dd className="flex min-w-0 flex-1 basis-52 items-center gap-sm">
                    <span className="min-w-0 flex-1 font-mono text-mono-sm wrap-anywhere whitespace-pre-wrap text-on-editor select-all">
                      {value || <em className="text-on-surface-muted select-none">empty</em>}
                    </span>
                    <button
                      type="button"
                      className={buttonClass('ghost', 'sm')}
                      onClick={() => void copy(id, value)}
                    >
                      <Icon name={copied === id ? 'check_circle' : 'content_copy'} size={16} />
                      {copied === id ? 'Copied' : 'Copy'}
                      <span className="sr-only"> {label}</span>
                    </button>
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      ))}
    </div>
  );
}
