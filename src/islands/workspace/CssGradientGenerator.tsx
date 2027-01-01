import { useId, useState } from 'react';
import { buttonClass, fieldClass } from '../../components/ui/variants';
import {
  gradientCss,
  gradientValue,
  MAX_STOPS,
  type Gradient,
  type GradientKind,
  type GradientStop,
} from '../../engines/css-gradient';
import { copyToClipboard } from '../../workspace/deliver';
import { Icon } from './Icon';
import { Select } from './OptionsBar';
import { Announcer, ResetButton, ToolbarButton, WorkspaceFooter } from './parts';

const START: Gradient = {
  kind: 'linear',
  angle: 90,
  stops: [
    { color: '#0f766e', at: 0 },
    { color: '#facc15', at: 100 },
  ],
  vivid: false,
  repeat: false,
};
const PAIRS = [
  { label: 'Sunset', colors: ['#f97316', '#db2777', '#4338ca'] },
  { label: 'Sea', colors: ['#0f172a', '#0e7490', '#a5f3fc'] },
  { label: 'Meadow', colors: ['#166534', '#bef264'] },
  { label: 'Paper', colors: ['#fefce8', '#fde68a'] },
];
const spread = (colors: readonly string[]): GradientStop[] =>
  colors.map((color, i) => ({ color, at: Math.round((i / (colors.length - 1)) * 100) }));

export function CssGradientGenerator({ name }: { name: string; sample: string; slug: string }) {
  const id = useId();
  const [gradient, setGradient] = useState(START);
  const [note, setNote] = useState('');
  const set = (patch: Partial<Gradient>) => {
    setNote('');
    setGradient((g) => ({ ...g, ...patch }));
  };
  const setStop = (index: number, patch: Partial<GradientStop>) =>
    set({ stops: gradient.stops.map((s, i) => (i === index ? { ...s, ...patch } : s)) });
  const css = gradientCss(gradient);

  const copy = async () => {
    try {
      await copyToClipboard(css);
      setNote('Copied');
    } catch {
      setNote('Your browser blocked copying. Select the CSS and copy it yourself.');
    }
  };
  const addStop = () => {
    const sorted = [...gradient.stops].sort((a, b) => a.at - b.at);
    const last = sorted.at(-1);
    const before = sorted.at(-2);
    // The new color goes between the last two, where it shows at once.
    set({
      stops: [
        ...gradient.stops,
        { color: '#ffffff', at: Math.round(((last?.at ?? 100) + (before?.at ?? 0)) / 2) },
      ],
    });
  };

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status="success"
    >
      <div className="grid overflow-hidden rounded-md border border-border bg-surface-secondary lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <form
          className="flex min-w-0 flex-col gap-md border-border p-md max-lg:border-b lg:border-r"
          onSubmit={(e) => e.preventDefault()}
        >
          <div className="grid grid-cols-2 gap-md">
            <label
              htmlFor={`${id}-shape`}
              className="flex flex-col gap-xs text-label-md text-on-surface-secondary"
            >
              Shape
              <Select
                id={`${id}-shape`}
                className="min-h-control-md w-full"
                value={gradient.kind}
                onChange={(e) => set({ kind: e.target.value as GradientKind })}
              >
                <option value="linear">Straight line</option>
                <option value="radial">Circle</option>
                <option value="conic">Around a point</option>
              </Select>
            </label>
            {gradient.kind !== 'radial' && (
              <label className="flex flex-col gap-xs text-label-md text-on-surface-secondary">
                Angle in degrees
                <input
                  type="number"
                  min={0}
                  max={360}
                  className={`${fieldClass} min-h-control-md`}
                  value={gradient.angle}
                  onChange={(e) =>
                    set({ angle: Math.min(360, Math.max(0, Number(e.target.value) || 0)) })
                  }
                />
              </label>
            )}
          </div>
          <fieldset className="flex flex-col gap-sm">
            <legend className="mb-xs text-label-md text-on-surface-secondary">
              Colors and where they stand
            </legend>
            {gradient.stops.map((stop, i) => (
              <div key={i} className="flex items-center gap-sm" data-stop>
                <input
                  type="color"
                  aria-label={`Color ${i + 1}`}
                  className="h-control-md w-14 shrink-0 cursor-pointer rounded-base border border-border-input bg-surface p-xs"
                  value={stop.color}
                  onChange={(e) => setStop(i, { color: e.target.value })}
                />
                <input
                  type="range"
                  aria-label={`Place of color ${i + 1} in percent`}
                  min={0}
                  max={100}
                  className="min-h-control min-w-0 flex-1 accent-primary"
                  value={stop.at}
                  onChange={(e) => setStop(i, { at: Number(e.target.value) })}
                />
                <span className="w-12 text-right font-mono text-mono-sm">{stop.at}%</span>
                <button
                  type="button"
                  className={buttonClass('ghost', 'sm')}
                  aria-label={`Remove color ${i + 1}`}
                  disabled={gradient.stops.length <= 2}
                  onClick={() => set({ stops: gradient.stops.filter((_, k) => k !== i) })}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
            ))}
            <div className="flex flex-wrap gap-xs">
              <button
                type="button"
                className={buttonClass('secondary', 'sm')}
                disabled={gradient.stops.length >= MAX_STOPS}
                onClick={addStop}
              >
                Add color
              </button>
              <button
                type="button"
                className={buttonClass('secondary', 'sm')}
                onClick={() =>
                  set({ stops: gradient.stops.map((s) => ({ ...s, at: 100 - s.at })).reverse() })
                }
              >
                <Icon name="swap_horiz" size={16} />
                Reverse
              </button>
            </div>
          </fieldset>
          <div className="flex flex-wrap gap-xs" role="group" aria-label="Start from">
            {PAIRS.map((pair) => (
              <button
                key={pair.label}
                type="button"
                className={buttonClass('secondary', 'sm')}
                onClick={() => set({ stops: spread(pair.colors) })}
              >
                {pair.label}
              </button>
            ))}
          </div>
          <label className="flex min-h-control cursor-pointer items-center gap-sm text-label-md">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={gradient.vivid}
              onChange={(e) => set({ vivid: e.target.checked })}
              aria-describedby={`${id}-vivid`}
            />
            Keep the middle colorful
          </label>
          <p id={`${id}-vivid`} className="-mt-md text-body-sm text-on-surface-secondary">
            Helps when the colors are opposites, such as blue and yellow.
          </p>
          <label className="flex min-h-control cursor-pointer items-center gap-sm text-label-md">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={gradient.repeat}
              onChange={(e) => set({ repeat: e.target.checked })}
            />
            Repeat as stripes
          </label>
        </form>
        <div className="flex min-w-0 flex-col" data-panel="output">
          <div
            className="min-h-56 flex-1"
            role="img"
            aria-label="Preview of the gradient"
            data-gradient-preview
            style={{ backgroundImage: gradientValue(gradient) }}
          />
          <div className="flex flex-wrap items-center gap-sm border-t border-border p-md">
            <ToolbarButton icon="content_copy" onClick={() => void copy()}>
              Copy CSS
            </ToolbarButton>
            {note && <span className="text-body-sm text-on-surface-secondary">{note}</span>}
            <ResetButton onClick={() => setGradient(START)} />
          </div>
          <pre
            className="border-t border-border bg-editor p-md font-mono text-mono-sm break-words whitespace-pre-wrap text-on-editor"
            data-css
          >
            {css}
          </pre>
        </div>
      </div>
      <Announcer message={note} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
