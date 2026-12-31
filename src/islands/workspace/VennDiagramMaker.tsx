import { useDeferredValue, useId, useMemo, useState } from 'react';
import { buttonClass, fieldClass } from '../../components/ui/variants';
import type { Background } from '../../engines/chart-shared/theme';
import {
  masksFor,
  parseSets,
  regionLabel,
  regionsFromLists,
  regionsFromNumbers,
  vennResult,
  type Region,
} from '../../engines/venn-diagram';
import { copyToClipboard } from '../../workspace/deliver';
import { FigureActions, FigureCanvas, groundOf } from './FigureView';
import { BarSelect } from './OptionsBar';
import { Message, WorkspaceFooter } from './parts';

interface Circle {
  name: string;
  text: string;
  color: string;
}

const COLORS = ['#257de0', '#f47230', '#00b894'];
const LIMIT = 1_000_000;

const fromSample = (sample: string): Circle[] =>
  parseSets(sample).map((s, i) => ({
    name: s.name,
    text: s.items.join('\n'),
    color: COLORS[i] ?? '#257de0',
  }));

function RegionList({ region }: { region: Region }) {
  const [note, setNote] = useState('');
  const copy = async () => {
    try {
      await copyToClipboard(region.items.join('\n'));
      setNote('Copied');
    } catch {
      setNote('Blocked by the browser');
    }
  };
  return (
    <li className="flex min-w-0 flex-col gap-xs rounded-sm border border-border p-sm" data-region>
      <div className="flex items-start justify-between gap-sm">
        <p className="min-w-0 text-label-md wrap-anywhere">
          {region.label}:{' '}
          <span className="tabular-nums">{region.count.toLocaleString('en-US')}</span>
        </p>
        {region.items.length > 0 && (
          <button
            type="button"
            className={buttonClass('ghost', 'sm')}
            aria-label={note ? `${note}: ${region.label}` : `Copy the list ${region.label}`}
            onClick={() => void copy()}
          >
            {note || 'Copy'}
          </button>
        )}
      </div>
      {region.items.length > 0 && (
        <p className="line-clamp-4 text-body-sm wrap-anywhere text-on-surface-secondary">
          {region.items.slice(0, 100).join(', ')}
        </p>
      )}
      <span role="status" className="sr-only">
        {note}
      </span>
    </li>
  );
}

export function VennDiagramMaker({ name, sample }: { name: string; sample: string }) {
  const id = useId();
  const [mode, setMode] = useState<'lists' | 'numbers'>('lists');
  const [circles, setCircles] = useState(() => fromSample(sample));
  const [numbers, setNumbers] = useState<string[]>(['12', '9', '5', '', '', '', '']);
  const [title, setTitle] = useState('');
  const [show, setShow] = useState<'auto' | 'items' | 'counts'>('auto');
  const [background, setBackground] = useState<Background>('white');
  const [ignoreCase, setIgnoreCase] = useState(true);

  const wanted = useMemo(
    () => ({ mode, circles, numbers, title, show, background, ignoreCase }),
    [mode, circles, numbers, title, show, background, ignoreCase],
  );
  // Typing stays quick with long lists: the picture may follow a moment later.
  const used = useDeferredValue(wanted);
  const names = used.circles.map((c, i) => c.name.trim() || `Circle ${i + 1}`);
  const tooLong = used.circles.reduce((n, c) => n + c.text.length, 0) > LIMIT;
  const drawn = useMemo(() => {
    if (tooLong) return null;
    const names = used.circles.map((c, i) => c.name.trim() || `Circle ${i + 1}`);
    const regions =
      used.mode === 'lists'
        ? regionsFromLists(
            used.circles.map((c, i) => ({ name: names[i] ?? '', items: c.text.split(/\r\n?|\n/) })),
            used.ignoreCase,
          )
        : regionsFromNumbers(
            names,
            used.numbers.map((n) => Math.max(0, Number(n.replaceAll(',', '')) || 0)),
          );
    return vennResult(names, regions, {
      title: used.title,
      show: used.show,
      background: used.background,
      colors: used.circles.map((c) => c.color),
    });
  }, [used, tooLong]);

  const change = (index: number, next: Partial<Circle>) =>
    setCircles((all) => all.map((c, i) => (i === index ? { ...c, ...next } : c)));
  const setCount = (count: number) =>
    setCircles((all) =>
      count === 2
        ? all.slice(0, 2)
        : [...all.slice(0, 2), { name: '', text: '', color: COLORS[2] ?? '#00b894' }],
    );
  const clear = () => {
    setCircles((all) => all.map((c) => ({ ...c, name: '', text: '' })));
    setNumbers(Array<string>(7).fill(''));
    setTitle('');
  };
  const small = `${fieldClass} min-h-control-md`;

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={drawn ? 'success' : 'invalid'}
    >
      <div className="grid overflow-hidden rounded-md border border-border-strong bg-surface-secondary lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex min-w-0 flex-col gap-md p-md">
          <div className="flex flex-wrap items-center gap-sm">
            <div role="group" aria-label="Fill the circles with" className="flex gap-xs">
              {(['lists', 'numbers'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  className={buttonClass('secondary', 'sm')}
                  onClick={() => setMode(m)}
                >
                  {m === 'lists' ? 'Lists' : 'Numbers'}
                </button>
              ))}
            </div>
            <div role="group" aria-label="Number of circles" className="flex gap-xs">
              {[2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={circles.length === n}
                  className={buttonClass('secondary', 'sm')}
                  onClick={() => circles.length !== n && setCount(n)}
                >
                  {n} circles
                </button>
              ))}
            </div>
            <span className="ml-auto flex gap-xs">
              <button
                type="button"
                className={buttonClass('neutral', 'sm')}
                onClick={() => {
                  setMode('lists');
                  setCircles(fromSample(sample));
                }}
              >
                Sample
              </button>
              <button type="button" className={buttonClass('danger', 'sm')} onClick={clear}>
                Clear
              </button>
            </span>
          </div>

          <div
            className={`grid gap-md ${circles.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'}`}
          >
            {circles.map((c, i) => (
              <fieldset key={i} className="flex flex-col gap-xs">
                <legend className="sr-only">Circle {i + 1}</legend>
                <div className="flex items-end gap-sm">
                  <div className="flex min-w-0 flex-1 flex-col gap-xs">
                    <label
                      htmlFor={`${id}n${i}`}
                      className="text-label-md text-on-surface-secondary"
                    >
                      Name of circle {i + 1}
                    </label>
                    <input
                      id={`${id}n${i}`}
                      type="text"
                      autoComplete="off"
                      className={small}
                      value={c.name}
                      onChange={(e) => change(i, { name: e.target.value })}
                    />
                  </div>
                  <input
                    type="color"
                    aria-label={`Color of circle ${i + 1}`}
                    title={`Color of circle ${i + 1}`}
                    className="h-control-md w-12 shrink-0 cursor-pointer rounded-base border border-border-input bg-surface p-xs"
                    value={c.color}
                    onChange={(e) => change(i, { color: e.target.value })}
                  />
                </div>
                {mode === 'lists' && (
                  <>
                    <label
                      htmlFor={`${id}t${i}`}
                      className="text-label-md text-on-surface-secondary"
                    >
                      List of circle {i + 1}, one item per line
                    </label>
                    <textarea
                      id={`${id}t${i}`}
                      rows={6}
                      spellCheck={false}
                      className={`${fieldClass} resize-y`}
                      value={c.text}
                      onChange={(e) => change(i, { text: e.target.value })}
                    />
                  </>
                )}
              </fieldset>
            ))}
          </div>

          {mode === 'numbers' && (
            <div className="grid grid-cols-2 gap-sm" data-numbers>
              {masksFor(circles.length).map((mask, i) => (
                <div key={mask} className="flex flex-col justify-end gap-xs">
                  <label
                    htmlFor={`${id}c${i}`}
                    className="text-label-md wrap-anywhere text-on-surface-secondary"
                  >
                    {regionLabel(
                      mask,
                      circles.map((c, k) => c.name.trim() || `circle ${k + 1}`),
                    )}
                  </label>
                  <input
                    id={`${id}c${i}`}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    className={`${small} font-mono tabular-nums`}
                    value={numbers[i] ?? ''}
                    onChange={(e) =>
                      setNumbers((all) => all.map((n, k) => (k === i ? e.target.value : n)))
                    }
                  />
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-end gap-md border-t border-border pt-md">
            <div className="flex min-w-40 flex-1 flex-col gap-xs">
              <label htmlFor={`${id}title`} className="text-label-md text-on-surface-secondary">
                Title
              </label>
              <input
                id={`${id}title`}
                type="text"
                autoComplete="off"
                className={small}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-md">
            {mode === 'lists' && (
              <BarSelect
                label="In the circles"
                value={show}
                onChange={(v) => setShow(v as typeof show)}
              >
                <option value="auto">Items if they fit</option>
                <option value="items">Items</option>
                <option value="counts">How many</option>
              </BarSelect>
            )}
            <BarSelect
              label="Background"
              value={background}
              onChange={(v) => setBackground(v as Background)}
            >
              <option value="white">White</option>
              <option value="transparent">Transparent</option>
              <option value="dark">Dark</option>
            </BarSelect>
            {mode === 'lists' && (
              <label className="inline-flex min-h-control cursor-pointer items-center gap-sm text-label-md">
                <input
                  type="checkbox"
                  className="cdt-switch"
                  checked={ignoreCase}
                  onChange={(e) => setIgnoreCase(e.target.checked)}
                />
                Ignore upper and lower case
              </label>
            )}
          </div>
        </div>

        <div
          className="flex min-w-0 flex-col gap-md border-border bg-surface p-md max-lg:border-t lg:border-l"
          data-panel="output"
        >
          {drawn ? (
            <>
              <div className="relative flex flex-wrap items-center gap-xs">
                <FigureActions figure={drawn.result} ready />
              </div>
              <div
                className="overflow-hidden rounded-sm border border-border bg-image-checker"
                style={{ background: groundOf(drawn.result) }} // CSSOM: allowed by CSP
              >
                <FigureCanvas
                  figure={drawn.result}
                  fluid
                  label={`Venn diagram of ${names.join(', ')}. The lists below say what is in each part.`}
                />
              </div>
              {drawn.hidden && (
                <Message
                  tone="info"
                  title="Not every item fits into the circles. All of them are in the lists below."
                />
              )}
              <ul className="grid gap-sm sm:grid-cols-2" aria-label="Parts of the diagram">
                {drawn.result.regions.map((region) => (
                  <RegionList key={region.mask} region={region} />
                ))}
              </ul>
            </>
          ) : (
            <Message tone="error" role="alert" title="The lists are larger than 1 MB." />
          )}
        </div>
      </div>
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
