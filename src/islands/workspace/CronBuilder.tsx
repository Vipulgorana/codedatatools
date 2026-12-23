/**
 * "Build a schedule" form on the Cron page. The expression field stays the single source: the form
 * shows whatever the expression says, and changing a choice writes a new expression.
 */
import { useState, type ReactNode } from 'react';
import {
  buildCronExpression,
  COMMON_SCHEDULES,
  DEFAULT_SCHEDULE,
  HOUR_STEPS,
  MINUTE_STEPS,
  readCronSchedule,
  type CronSchedule,
  type RepeatUnit,
} from '../../engines/cron-build';

const two = (n: number) => String(n).padStart(2, '0');
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

const HOURS = range(0, 23);
const MONTHS = [
  'Every month',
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
/** Monday first; the value is the cron number. */
const WEEKDAYS = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 0, label: 'Sun' },
] as const;

function Field(props: {
  id: string;
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-xs">
      <label htmlFor={props.id} className="text-label-md text-on-surface-secondary">
        {props.label}
      </label>
      <select
        id={props.id}
        className="min-h-control-md w-full rounded-base border border-border-input bg-surface px-sm py-xs text-body-sm text-on-surface"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      >
        {props.children}
      </select>
    </div>
  );
}

const numberOptions = (values: readonly number[], label: (n: number) => string = String) =>
  values.map((n) => (
    <option key={n} value={n}>
      {label(n)}
    </option>
  ));

export function CronBuilder(props: { expression: string; onChange: (expression: string) => void }) {
  // Kept so that a choice survives when two forms give the same expression (hours 9 to 9 = daily).
  const [last, setLast] = useState<CronSchedule>(
    () => readCronSchedule(props.expression) ?? DEFAULT_SCHEDULE,
  );
  const typed = props.expression.trim().replace(/\s+/g, ' ');
  const matching = buildCronExpression(last) === typed ? last : readCronSchedule(typed);
  const s = matching ?? last;

  function update(patch: Partial<CronSchedule>) {
    const next = { ...s, ...patch };
    setLast(next);
    props.onChange(buildCronExpression(next));
  }

  const hasWindow = s.repeat === 'minutes' || s.repeat === 'hours';
  const hasTime = s.repeat === 'day' || s.repeat === 'month';
  const common = COMMON_SCHEDULES.some((c) => c.expression === typed) ? typed : '';

  return (
    <fieldset
      className="flex min-w-0 flex-col gap-md rounded-md border border-border bg-surface p-md"
      data-cron-builder
    >
      <legend className="px-xs text-label-md text-on-surface">Build a schedule</legend>
      <div className="grid grid-cols-2 gap-md lg:grid-cols-4">
        <div className="col-span-2">
          <Field
            id="cb-common"
            label="Common schedules"
            value={common}
            onChange={(v) => {
              if (v) props.onChange(v);
            }}
          >
            <option value="">Choose one, or set it below</option>
            {COMMON_SCHEDULES.map((c) => (
              <option key={c.expression} value={c.expression}>
                {c.label}
              </option>
            ))}
          </Field>
        </div>
        <Field
          id="cb-repeat"
          label="Repeat"
          value={s.repeat}
          onChange={(v) => update({ repeat: v as RepeatUnit })}
        >
          <option value="minutes">By the minute</option>
          <option value="hours">By the hour</option>
          <option value="day">On chosen days</option>
          <option value="month">Once a month or year</option>
        </Field>

        {s.repeat === 'minutes' && (
          <Field
            id="cb-every-minutes"
            label="Every"
            value={s.everyMinutes}
            onChange={(v) => update({ everyMinutes: Number(v) })}
          >
            {numberOptions(MINUTE_STEPS, (n) => (n === 1 ? '1 minute' : `${n} minutes`))}
          </Field>
        )}
        {s.repeat === 'hours' && (
          <Field
            id="cb-every-hours"
            label="Every"
            value={s.everyHours}
            onChange={(v) => update({ everyHours: Number(v) })}
          >
            {numberOptions(HOUR_STEPS, (n) => (n === 1 ? '1 hour' : `${n} hours`))}
          </Field>
        )}
        {s.repeat === 'month' && (
          <>
            <Field
              id="cb-month"
              label="Month"
              value={s.month}
              onChange={(v) => update({ month: Number(v) })}
            >
              {numberOptions(range(0, 12), (n) => MONTHS[n] ?? '')}
            </Field>
            <Field
              id="cb-day-of-month"
              label="Day of the month"
              value={s.dayOfMonth}
              onChange={(v) => update({ dayOfMonth: Number(v) })}
            >
              {numberOptions(range(1, 31))}
            </Field>
          </>
        )}
        {hasWindow && (
          <>
            <Field
              id="cb-from"
              label="First hour"
              value={s.fromHour}
              onChange={(v) => {
                const fromHour = Number(v);
                update({ fromHour, toHour: Math.max(fromHour, s.toHour) });
              }}
            >
              {numberOptions(HOURS, two)}
            </Field>
            <Field
              id="cb-to"
              label="Last hour (included)"
              value={s.toHour}
              onChange={(v) => {
                const toHour = Number(v);
                update({ toHour, fromHour: Math.min(toHour, s.fromHour) });
              }}
            >
              {numberOptions(HOURS, two)}
            </Field>
          </>
        )}
        {hasTime && (
          <Field
            id="cb-hour"
            label="Hour"
            value={s.hour}
            onChange={(v) => update({ hour: Number(v) })}
          >
            {numberOptions(HOURS, two)}
          </Field>
        )}
        {s.repeat !== 'minutes' && (
          <Field
            id="cb-minute"
            label="Minute"
            value={s.minute}
            onChange={(v) => update({ minute: Number(v) })}
          >
            {numberOptions(range(0, 59), two)}
          </Field>
        )}
      </div>

      {s.repeat !== 'month' && (
        <div
          role="group"
          aria-label="Days of the week"
          className="flex flex-wrap gap-x-md gap-y-xs"
        >
          {WEEKDAYS.map((d) => {
            const checked = s.weekdays.includes(d.value);
            return (
              <label
                key={d.value}
                className="flex min-h-6 items-center gap-xs pointer-coarse:min-h-control text-body-sm text-on-surface"
              >
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={checked}
                  disabled={checked && s.weekdays.length === 1}
                  onChange={() =>
                    update({
                      weekdays: checked
                        ? s.weekdays.filter((x) => x !== d.value)
                        : [...s.weekdays, d.value],
                    })
                  }
                />
                {d.label}
              </label>
            );
          })}
        </div>
      )}

      {matching === null && (
        <p className="text-body-sm text-on-surface-secondary">
          These choices do not show the expression above, which has a form the builder does not
          cover. Changing one of them replaces it.
        </p>
      )}
      {matching !== null && s.repeat === 'month' && s.dayOfMonth > 28 && (
        <p className="text-body-sm text-on-surface-secondary">
          Months without a day {s.dayOfMonth} are skipped.
        </p>
      )}
    </fieldset>
  );
}
