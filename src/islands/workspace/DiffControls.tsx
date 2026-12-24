/** The bar above a comparison: how many differences, which kinds are marked, and steps. */
import type { ReactNode } from 'react';
import { buttonClass } from '../../components/ui/variants';
import type { DiffRowTone } from './DiffRows';
import { Icon } from './Icon';

export type DiffTone = Exclude<DiffRowTone, 'same'>;

const SIGNS: Record<DiffTone, { sign: string; cls: string }> = {
  removed: { sign: '−', cls: 'text-error-fg' },
  added: { sign: '+', cls: 'text-success-fg' },
  type: { sign: 'T', cls: 'text-primary' },
  value: { sign: '~', cls: 'text-warning-fg' },
};

const chip =
  'inline-flex min-h-control cursor-pointer items-center gap-xs rounded-base border border-border-input bg-surface px-sm text-label-md text-on-surface select-none';

export function DiffFilters(props: {
  filters: readonly { tone: DiffTone; count: number; label: string }[];
  hidden: ReadonlySet<DiffTone>;
  onToggle: (tone: DiffTone) => void;
}) {
  return (
    <div role="group" aria-label="Kinds of difference" className="flex flex-wrap gap-xs">
      {props.filters.map(({ tone, count, label }) => (
        <label key={tone} className={`${chip} has-disabled:cursor-default`}>
          <input
            type="checkbox"
            checked={count > 0 && !props.hidden.has(tone)}
            disabled={count === 0}
            onChange={() => props.onToggle(tone)}
          />
          <span aria-hidden="true" className={`font-mono font-bold ${SIGNS[tone].cls}`}>
            {SIGNS[tone].sign}
          </span>
          {count.toLocaleString('en-US')} {label}
        </label>
      ))}
    </div>
  );
}

export function ViewSwitch<T extends string>(props: {
  value: T;
  views: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label="View"
      className="inline-flex rounded-base border border-border-input"
    >
      {props.views.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={props.value === value}
          onClick={() => props.onChange(value)}
          className={`min-h-control cursor-pointer px-md text-label-md first:rounded-l-base last:rounded-r-base ${
            props.value === value
              ? 'bg-primary-container text-on-primary-container'
              : 'bg-surface text-on-surface hover:bg-surface-secondary'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function DiffSteps(props: {
  /** Position from 1, or 0 when none is selected. */
  position: number;
  total: number;
  onStep: (delta: -1 | 1) => void;
}) {
  const step = (delta: -1 | 1, name: string): ReactNode => (
    <button
      type="button"
      className={buttonClass('secondary', 'sm')}
      aria-label={name}
      title={name}
      disabled={props.total === 0}
      onClick={() => props.onStep(delta)}
    >
      <Icon
        name="keyboard_arrow_down"
        size={18}
        {...(delta < 0 ? { className: 'rotate-180' } : {})}
      />
    </button>
  );
  return (
    <div className="inline-flex items-center gap-xs">
      {step(-1, 'Previous difference')}
      <span className="min-w-16 text-center text-label-md text-on-surface-secondary tabular-nums">
        {props.position.toLocaleString('en-US')} of {props.total.toLocaleString('en-US')}
      </span>
      {step(1, 'Next difference')}
    </div>
  );
}
