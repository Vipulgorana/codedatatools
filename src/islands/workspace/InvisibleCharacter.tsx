import { useId, useState } from 'react';
import { buttonClass, fieldClass } from '../../components/ui/variants';
import {
  BLANK_CHARACTERS,
  BLANK_MAX_COUNT,
  engine,
  type BlankCharacter,
} from '../../engines/blank-characters';
import { codePointLabel } from '../../engines/invisible-shared/characters';
import { copyToClipboard } from '../../workspace/deliver';
import { Icon } from './Icon';
import { Announcer, Message, WorkspaceFooter } from './parts';

export function InvisibleCharacter({ name }: { name: string; sample: string; slug: string }) {
  const id = useId();
  const [count, setCount] = useState('1');
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState<number | null>(null);
  const [text, setText] = useState('');
  const times = Math.min(BLANK_MAX_COUNT, Math.max(1, Math.floor(Number(count)) || 1));
  const result = text === '' ? null : engine(text, undefined, { progress: () => undefined });

  const copy = async (character: BlankCharacter) => {
    try {
      await copyToClipboard(String.fromCodePoint(character.code).repeat(times));
      setCopied(character.code);
      setNote(`Copied ${times === 1 ? '' : `${times} × `}${character.name}.`);
    } catch {
      setCopied(null);
      setNote('Your browser blocked copying. Allow the clipboard for this site and try again.');
    }
  };

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status="success"
    >
      <div className="grid overflow-hidden rounded-md border border-border bg-surface-secondary lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="flex min-w-0 flex-col" data-panel="output">
          <div className="flex flex-wrap items-center gap-md border-b border-border p-md">
            <label htmlFor={`${id}-count`} className="text-label-md">
              How many
            </label>
            <div className="w-24">
              {' '}
              <input
                id={`${id}-count`}
                type="number"
                inputMode="numeric"
                min={1}
                max={BLANK_MAX_COUNT}
                className={`${fieldClass} min-h-control-md`}
                value={count}
                onChange={(e) => setCount(e.target.value)}
              />
            </div>
            {note && <span className="text-body-sm text-on-surface-secondary">{note}</span>}
          </div>
          <ul className="divide-y divide-border bg-surface">
            {BLANK_CHARACTERS.map((character) => (
              <li
                key={character.code}
                data-character={codePointLabel(character.code)}
                className="flex items-center gap-md px-md py-sm"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-10 min-w-14 shrink-0 items-center justify-center text-[1.25rem]"
                >
                  <span className="bg-primary-container">
                    {String.fromCodePoint(character.code)}
                  </span>
                  {!character.wide && <span className="h-6 border-l border-border-strong" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-label-md">
                    {character.name}{' '}
                    <span className="font-mono text-mono-sm text-on-surface-secondary">
                      {codePointLabel(character.code)}
                    </span>
                  </span>
                  <span className="block text-body-sm text-on-surface-secondary">
                    {character.use}
                  </span>
                </span>
                <button
                  type="button"
                  className={buttonClass('secondary', 'md')}
                  aria-label={`Copy ${character.name}`}
                  onClick={() => void copy(character)}
                >
                  <Icon
                    name={copied === character.code ? 'check_circle' : 'content_copy'}
                    size={16}
                  />
                  Copy
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex min-w-0 flex-col gap-md border-border p-md max-lg:border-t lg:border-l lg:p-lg">
          <label htmlFor={`${id}-test`} className="text-label-md">
            Paste here to check what you have
          </label>
          <textarea
            id={`${id}-test`}
            rows={4}
            spellCheck={false}
            className={`${fieldClass} resize-y`}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {result?.output ? (
            <ul className="flex flex-col gap-xs text-body-sm" data-blank-report>
              {result.output.split('\n').map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : (
            <p className="text-body-sm text-on-surface-secondary">
              The field is empty. After you paste, this shows the hidden characters in it.
            </p>
          )}
          {result?.diagnostics[0] && (
            <Message tone="warning" title={result.diagnostics[0].message} />
          )}
        </div>
      </div>
      <Announcer message={note} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
