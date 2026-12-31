import { useState } from 'react';
import { engine, type PaletteData } from '../../engines/color-palette';
import { randomIntBelow, createCryptoUint32Source } from '../../engines/random-shared';
import { buttonClass } from '../../components/ui/variants';
import { copyToClipboard } from '../../workspace/deliver';
import { Icon } from './Icon';
import { Announcer, Message, WorkspaceFooter } from './parts';

const START = '#3366cc';

export function ColorPaletteGenerator({ name }: { name: string; sample: string; slug: string }) {
  const [text, setText] = useState(START);
  const [note, setNote] = useState('');
  const result = engine(text, undefined, { progress: () => undefined });
  const data = result.ok ? (result.data as PaletteData) : undefined;

  async function copy(value: string) {
    try {
      await copyToClipboard(value);
      setNote(`Copied ${value}`);
    } catch {
      setNote('Clipboard unavailable in this browser context.');
    }
  }

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={data ? 'success' : 'invalid'}
    >
      <div className="flex flex-wrap items-end gap-sm rounded-md border border-border bg-surface-secondary p-md">
        <label className="flex min-w-[min(100%,14rem)] flex-1 flex-col gap-xs text-label-md text-on-surface-secondary">
          Base color
          <input
            type="text"
            value={text}
            spellCheck={false}
            className="min-h-control-md rounded-base border border-border-input bg-surface px-md py-xs font-mono text-body-sm text-on-surface"
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-xs text-label-md text-on-surface-secondary">
          Pick
          <input
            type="color"
            value={data?.base ?? START}
            className="h-10 w-16 rounded-base border border-border-input bg-surface"
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <button
          type="button"
          className={buttonClass('secondary', 'md')}
          onClick={() =>
            setText(
              `#${randomIntBelow(0x1000000, createCryptoUint32Source()).toString(16).padStart(6, '0')}`,
            )
          }
        >
          <Icon name="shuffle" size={18} />
          Random color
        </button>
        <button
          type="button"
          className={buttonClass('secondary', 'md')}
          disabled={!data}
          onClick={() =>
            void copy(
              (data?.groups ?? [])
                .flatMap((g) => g.colors.map((c, i) => `--${g.id}-${i + 1}: ${c};`))
                .join('\n'),
            )
          }
        >
          <Icon name="content_copy" size={18} />
          Copy as CSS variables
        </button>
      </div>

      {!data && <Message tone="error" role="alert" title={result.diagnostics[0]?.message ?? ''} />}
      {data?.groups.map((group) => (
        <div
          key={group.id}
          data-group={group.id}
          className="rounded-md border border-border bg-surface-secondary p-sm"
        >
          <h2 className="pb-xs text-label-md text-on-surface">{group.label}</h2>
          <ul className="flex flex-wrap gap-xs">
            {group.colors.map((color, i) => (
              <li key={i}>
                <button
                  type="button"
                  aria-label={`Copy ${color}`}
                  className="flex flex-col items-center gap-xs rounded-base p-xs hover:bg-surface"
                  onClick={() => void copy(color)}
                >
                  <svg width="72" height="48" aria-hidden="true">
                    <rect width="72" height="48" rx="6" fill={color} />
                  </svg>
                  <span className="font-mono text-label-sm text-on-surface">{color}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p role="status" className="text-label-sm text-primary">
        {note}
      </p>
      <Announcer message={note} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
