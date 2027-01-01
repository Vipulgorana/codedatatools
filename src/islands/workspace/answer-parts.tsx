/** Controls shared by the tools that show a large answer beside what was typed (ADR-127). */
import { useState, type ReactNode } from 'react';
import { buttonClass } from '../../components/ui/variants';
import { Select } from './OptionsBar';

export const inputClass =
  'min-h-control-md w-full min-w-0 rounded-base border border-border-input bg-surface px-md py-xs text-body-md text-on-surface';

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** "Friday, 1 January 2027" for a yyyy-mm-dd date, without a time zone shifting the day. */
export function longDay(iso: string): string {
  const time = Date.parse(`${iso}T00:00:00Z`);
  return Number.isNaN(time)
    ? iso
    : new Intl.DateTimeFormat('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(time);
}

export function todayIso(): string {
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

const toIso = (day: string, month: string, year: string) =>
  day && year.length === 4 ? `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}` : '';

/** Day, month and year. A year far back is typed, where a calendar needs it to be clicked to. */
export function DateField(props: {
  id: string;
  label: string;
  value: string;
  onChange: (iso: string) => void;
}) {
  const split = (iso: string) => {
    const [year = '', month = '1', day = ''] = iso.split('-');
    return { day: day && String(Number(day)), month: String(Number(month) || 1), year };
  };
  const [parts, setParts] = useState(() => split(props.value));
  const [given, setGiven] = useState(props.value);
  // Reset and "Today" change the value from outside.
  if (given !== props.value) {
    setGiven(props.value);
    if (props.value && props.value !== toIso(parts.day, parts.month, parts.year))
      setParts(split(props.value));
  }
  const set = (patch: Partial<typeof parts>) => {
    const next = { ...parts, ...patch };
    const iso = toIso(next.day, next.month, next.year);
    setParts(next);
    setGiven(iso);
    props.onChange(iso);
  };
  const digits = (text: string, most: number) => text.replace(/\D/g, '').slice(0, most);
  return (
    <fieldset className="flex min-w-0 flex-col gap-xs">
      <legend className="mb-xs text-label-md text-on-surface-secondary">{props.label}</legend>
      <div className="flex gap-xs">
        <input
          id={props.id}
          inputMode="numeric"
          aria-label={`${props.label}: day`}
          placeholder="Day"
          className={`${inputClass} max-w-16`}
          value={parts.day}
          onChange={(e) => set({ day: digits(e.target.value, 2) })}
        />
        <Select
          id={`${props.id}-month`}
          aria-label={`${props.label}: month`}
          className="min-h-control-md min-w-0 flex-1"
          value={parts.month}
          onChange={(e) => set({ month: e.target.value })}
        >
          {MONTHS.map((name, i) => (
            <option key={name} value={String(i + 1)}>
              {name}
            </option>
          ))}
        </Select>
        <input
          inputMode="numeric"
          aria-label={`${props.label}: year`}
          placeholder="Year"
          className={`${inputClass} max-w-20`}
          value={parts.year}
          onChange={(e) => set({ year: digits(e.target.value, 4) })}
        />
      </div>
    </fieldset>
  );
}

/** A few short choices, all in view. */
export function Choices(props: {
  label: string;
  value: string;
  choices: readonly { value: string; label: ReactNode; name?: string }[];
  onChoose: (value: string) => void;
  hideLabel?: boolean;
}) {
  return (
    <div role="group" aria-label={props.label} className="flex flex-col gap-xs">
      {!props.hideLabel && (
        <span className="text-label-md text-on-surface-secondary">{props.label}</span>
      )}
      <div className="flex flex-wrap gap-xs">
        {props.choices.map((choice) => (
          <button
            key={choice.value}
            type="button"
            className={buttonClass('secondary', 'sm')}
            aria-pressed={choice.value === props.value}
            aria-label={choice.name}
            onClick={() => props.onChoose(choice.value)}
          >
            {choice.label}
          </button>
        ))}
      </div>
    </div>
  );
}
