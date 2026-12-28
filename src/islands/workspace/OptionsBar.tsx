/** The options of a tool: one row on a wide screen, a Settings sheet on a phone (ADR-061). */
import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { buttonClass } from '../../components/ui/variants';
import { Icon } from './Icon';

export type OptionValue = string | number | boolean;

interface OptionBase {
  id: string;
  /** Short enough for one row: aim for three words or fewer, and put the rest in `hint`. */
  label: string;
  /** One sentence on what the option does, for people who see it for the first time. */
  hint?: string;
}
export type SelectOption = OptionBase & {
  type: 'select';
  default: string;
  choices: readonly { value: string; label: string; hint?: string }[];
  /** Every choice in view with a line about it, for the one decision that matters most. */
  cards?: boolean;
  /** Draws the choices side by side on wide screens. */
  segmented?: boolean;
};
export type CheckboxOption = OptionBase & { type: 'checkbox'; default: boolean };
export type NumberOption = OptionBase & {
  type: 'number';
  default: number;
  min: number;
  max: number;
  step?: number;
};
export type TextOption = OptionBase & {
  type: 'text';
  default: string;
  placeholder?: string;
  /** Room for one word, such as a field name. */
  short?: boolean;
  /** Opens the keyboard with digits on a phone. */
  isDecimal?: boolean;
};
export type OptionField = SelectOption | CheckboxOption | NumberOption | TextOption;

interface OptionsProps {
  options: readonly OptionField[];
  values: Readonly<Record<string, OptionValue>>;
  onChange: (id: string, value: OptionValue, isTyping?: boolean) => void;
}

/**
 * Explains one option. Opens on hover, focus or tap, stays open while the pointer is on the text and
 * closes with Escape (WCAG 1.4.13).
 */
function Hint({ id, label, text }: { id: string; label: string; text: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const tip = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open || !tip.current) return;
    const el = tip.current;
    el.style.translate = ''; // CSSOM: allowed by CSP
    const { left, right } = el.getBoundingClientRect();
    const shift = Math.max(
      8 - left,
      -Math.max(0, right - document.documentElement.clientWidth + 8),
    );
    if (shift !== 0) el.style.translate = `${Math.round(shift)}px 0`;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onDown = (e: PointerEvent) => {
      if (ref.current && !e.composedPath().includes(ref.current)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  return (
    <span
      ref={ref}
      className="relative inline-flex"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(false)}
    >
      <button
        type="button"
        aria-label={`About ${label}`}
        aria-describedby={id}
        className="inline-flex size-6 pointer-coarse:size-11 cursor-help items-center justify-center rounded-full text-on-surface-secondary hover:text-on-surface"
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen(true)}
      >
        <Icon name="info" size={16} />
      </button>
      <span
        ref={tip}
        id={id}
        role="tooltip"
        hidden={!open}
        className="absolute top-full left-0 z-20 w-max max-w-[min(18rem,calc(100vw-2rem))] pt-xs"
      >
        <span className="block rounded-base border border-border-strong bg-surface px-md py-sm text-body-sm text-on-surface shadow-overlay">
          {text}
        </span>
      </span>
    </span>
  );
}

/** The one dropdown style of the site: a native select with its own arrow. */
export function Select({ className = '', ...props }: ComponentProps<'select'>) {
  return (
    <span className="relative inline-flex max-w-full shrink-0 items-center">
      <select {...props} className={`cdt-select ${className}`} />
      <Icon
        name="keyboard_arrow_down"
        size={18}
        className="pointer-events-none absolute right-1.5"
      />
    </span>
  );
}

function Field(props: {
  option: Exclude<OptionField, CheckboxOption>;
  controlId: string;
  describedBy: string | undefined;
  value: OptionValue | undefined;
  onChange: OptionsProps['onChange'];
}) {
  const { option: o, controlId, describedBy, onChange } = props;
  const value = props.value ?? o.default;
  if (o.type === 'select')
    return (
      <Select
        id={controlId}
        aria-describedby={describedBy}
        value={String(value)}
        onChange={(e) => onChange(o.id, e.target.value)}
      >
        {o.choices.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </Select>
    );
  if (o.type === 'number')
    return (
      <input
        id={controlId}
        aria-describedby={describedBy}
        type="number"
        min={o.min}
        max={o.max}
        step={o.step ?? 1}
        className="cdt-field w-20 font-mono tabular-nums"
        value={Number(value)}
        onChange={(e) => {
          const parsed = Number.parseInt(e.target.value, 10);
          onChange(o.id, Number.isNaN(parsed) ? o.min : parsed, true);
        }}
      />
    );
  return (
    <input
      id={controlId}
      aria-describedby={describedBy}
      type="text"
      className={`cdt-field max-w-full font-mono ${o.short ? 'w-28' : 'w-80'}`}
      value={String(value)}
      placeholder={o.placeholder}
      inputMode={o.isDecimal ? 'decimal' : undefined}
      onChange={(e) => onChange(o.id, e.target.value)}
    />
  );
}

/** A few short choices, all in view. */
function Segments({
  option: o,
  value,
  onChange,
}: {
  option: SelectOption;
  value: OptionValue | undefined;
  onChange: OptionsProps['onChange'];
}) {
  const name = useId();
  return (
    <fieldset className="flex min-w-0 items-center gap-sm">
      <legend className="sr-only">{o.label}</legend>
      <span aria-hidden="true" className="text-label-md text-on-surface-secondary">
        {o.label}
      </span>
      <span className="cdt-segmented">
        {o.choices.map((c) => (
          <label key={c.value}>
            <input
              type="radio"
              name={name}
              value={c.value}
              className="sr-only"
              checked={(value ?? o.default) === c.value}
              onChange={() => onChange(o.id, c.value)}
            />
            {c.label}
          </label>
        ))}
      </span>
    </fieldset>
  );
}

function Cards({
  option: o,
  value,
  onChange,
}: {
  option: SelectOption;
  value: OptionValue | undefined;
  onChange: OptionsProps['onChange'];
}) {
  const name = useId();
  return (
    <fieldset className="flex w-full min-w-0 flex-col gap-xs">
      <legend className="pb-xs text-label-lg text-on-surface">{o.label}</legend>
      {o.choices.map((c) => (
        <label key={c.value} className="cdt-choice">
          <input
            type="radio"
            name={name}
            className="sr-only"
            checked={(value ?? o.default) === c.value}
            onChange={() => onChange(o.id, c.value)}
          />
          <span className="text-label-lg text-on-surface">{c.label}</span>
          {c.hint && <span className="text-body-sm text-on-surface-secondary">{c.hint}</span>}
        </label>
      ))}
    </fieldset>
  );
}

/** Its value needs the whole width of the panel, so the label goes above it. */
const isWide = (o: OptionField) =>
  o.type === 'text' || (o.type === 'select' && o.choices.some((c) => c.label.length > 18));

/** Tools with fewer options keep them in one line: a column would stay almost empty. */
export const PANEL_MIN_OPTIONS = 3;

/** Dropdowns and fields first, then the switches, in the order the tool lists them. */
export function OptionsBar({ options, values, onChange }: OptionsProps) {
  const uid = useId();
  const fields = options.filter((o) => o.type !== 'checkbox');
  const switches = options.filter((o) => o.type === 'checkbox');
  const hint = (o: OptionField) =>
    o.hint && <Hint id={`${uid}${o.id}-hint`} label={o.label} text={o.hint} />;
  return (
    <div
      role="group"
      aria-label="Options"
      className="flex min-w-0 flex-wrap items-center gap-x-lg gap-y-xs px-md py-xs"
      data-options
    >
      {fields.map((o) =>
        o.type === 'select' && o.cards ? (
          <Cards key={o.id} option={o} value={values[o.id]} onChange={onChange} />
        ) : o.type === 'select' && o.segmented ? (
          <span key={o.id} className="inline-flex max-w-full items-center gap-sm">
            <Segments option={o} value={values[o.id]} onChange={onChange} />
            {hint(o)}
          </span>
        ) : (
          <span key={o.id} className="inline-flex max-w-full items-center gap-sm">
            <label
              htmlFor={uid + o.id}
              className="shrink-0 text-label-md text-on-surface-secondary"
            >
              {o.label}
            </label>
            <Field
              option={o}
              controlId={uid + o.id}
              describedBy={o.hint && `${uid}${o.id}-hint`}
              value={values[o.id]}
              onChange={onChange}
            />
            {hint(o)}
          </span>
        ),
      )}
      {fields.length > 0 && switches.length > 0 && (
        <span className="h-5 w-px bg-border-strong max-lg:hidden" />
      )}
      {switches.map((o) => (
        <span key={o.id} className="inline-flex items-center">
          <label className="inline-flex min-h-control cursor-pointer items-center gap-sm text-label-md text-on-surface select-none">
            <input
              type="checkbox"
              className="cdt-switch"
              aria-describedby={o.hint && `${uid}${o.id}-hint`}
              checked={(values[o.id] ?? o.default) === true}
              onChange={(e) => onChange(o.id, e.target.checked)}
            />
            {o.label}
          </label>
          {hint(o)}
        </span>
      ))}
    </div>
  );
}

/**
 * Wide screens, from three options: a column joined to the editors, one option under the other with its
 * explanation. `fitEditors`: as tall as the editors beside it, and scrolls when it holds more.
 */
export function OptionsPanel({
  options,
  values,
  onChange,
  onReset,
  fitEditors = false,
}: OptionsProps & { onReset: () => void; fitEditors?: boolean }) {
  const uid = useId();
  const fields = options.filter((o) => o.type !== 'checkbox');
  const switches = options.filter((o) => o.type === 'checkbox');
  const hintText = (o: OptionField) =>
    o.hint && (
      <span id={`${uid}${o.id}-hint`} className="text-body-sm text-on-surface-secondary">
        {o.hint}
      </span>
    );
  return (
    <div role="group" aria-label="Options" className="cdt-panel" data-options>
      <div className="flex min-h-control-md items-center gap-xs border-b border-border bg-surface-secondary py-xs pr-xs pl-md">
        <Icon name="tune" size={16} className="text-on-surface-secondary" />
        <span className="flex-1 text-label-md text-on-surface">Settings</span>
        <ResetOptions options={options} values={values} onReset={onReset} />
      </div>
      <div className="relative flex-1">
        <div className={`flex flex-col ${fitEditors ? 'absolute inset-0 overflow-y-auto' : ''}`}>
          <div className="flex flex-col gap-sm p-md">
            {fields.map((o) => (
              <div key={o.id} className="flex flex-col gap-xs">
                <div
                  className={
                    isWide(o) ? 'flex flex-col gap-xs' : 'flex items-center justify-between gap-sm'
                  }
                >
                  <label htmlFor={uid + o.id} className="text-label-md text-on-surface">
                    {o.label}
                  </label>
                  <Field
                    option={o}
                    controlId={uid + o.id}
                    describedBy={o.hint && `${uid}${o.id}-hint`}
                    value={values[o.id]}
                    onChange={onChange}
                  />
                </div>
                {hintText(o)}
              </div>
            ))}
          </div>
          {switches.length > 0 && (
            <div
              className={`flex flex-col gap-md p-md ${fields.length > 0 ? 'border-t border-border' : ''}`}
            >
              {switches.map((o) => (
                <div key={o.id} className="flex flex-col">
                  <span className="flex items-center justify-between gap-md">
                    <label htmlFor={uid + o.id} className="text-label-md text-on-surface">
                      {o.label}
                    </label>
                    <input
                      id={uid + o.id}
                      type="checkbox"
                      className="cdt-switch"
                      aria-describedby={o.hint && `${uid}${o.id}-hint`}
                      checked={(values[o.id] ?? o.default) === true}
                      onChange={(e) => onChange(o.id, e.target.checked)}
                    />
                  </span>
                  {hintText(o)}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** The phone version: one option per line, with its explanation in view. */
export function OptionsList({ options, values, onChange }: OptionsProps) {
  const uid = useId();
  return (
    <div className="flex flex-col divide-y divide-border" data-options>
      {options.map((o) => {
        const hint = o.hint && (
          <span id={`${uid}${o.id}-hint`} className="text-body-sm text-on-surface-secondary">
            {o.hint}
          </span>
        );
        const row = 'flex items-center justify-between gap-md px-md py-sm';
        const text = 'flex min-w-0 flex-col text-label-lg text-on-surface';
        if (o.type === 'select' && o.cards)
          return (
            <div key={o.id} className="px-md py-sm">
              <Cards option={o} value={values[o.id]} onChange={onChange} />
            </div>
          );
        return o.type === 'checkbox' ? (
          <div key={o.id} className={row}>
            <span className={text}>
              <label htmlFor={uid + o.id}>{o.label}</label>
              {hint}
            </span>
            <input
              id={uid + o.id}
              type="checkbox"
              className="cdt-switch"
              aria-describedby={o.hint && `${uid}${o.id}-hint`}
              checked={(values[o.id] ?? o.default) === true}
              onChange={(e) => onChange(o.id, e.target.checked)}
            />
          </div>
        ) : (
          // A control too wide to sit beside its name moves below it instead of covering it.
          <div key={o.id} className={`${row} flex-wrap`}>
            <span className={`${text} flex-1 basis-28`}>
              <label htmlFor={uid + o.id}>{o.label}</label>
              {hint}
            </span>
            <Field
              option={o}
              controlId={uid + o.id}
              describedBy={o.hint && `${uid}${o.id}-hint`}
              value={values[o.id]}
              onChange={onChange}
            />
          </div>
        );
      })}
    </div>
  );
}

/** Puts every option back to its default. The input and the result stay. */
export function ResetOptions({
  options,
  values,
  onReset,
}: Omit<OptionsProps, 'onChange'> & { onReset: () => void }) {
  const changed = options.some((o) => (values[o.id] ?? o.default) !== o.default);
  return (
    <button
      type="button"
      className={buttonClass('ghost', 'sm')}
      aria-disabled={changed ? undefined : 'true'}
      onClick={() => {
        if (changed) onReset();
      }}
    >
      <Icon name="restart_alt" size={16} />
      Reset<span className="sr-only"> options</span>
      {!changed && (
        <span className="sr-only"> (unavailable: all options are at their default)</span>
      )}
    </button>
  );
}

/** What an option is set to, for the summary on a phone. A switch that is off says nothing. */
function summaryOf(o: OptionField, value: OptionValue): string | undefined {
  if (o.type === 'checkbox') return value === true ? o.label : undefined;
  if (o.type === 'select') return o.choices.find((c) => c.value === value)?.label;
  // In the number fields, 0 means "no limit" or "follows the other side", and reads like a mistake.
  if (!value || value === '0') return undefined;
  return `${o.label} ${value}`;
}

/**
 * Phones: one row above the editor shows that there are settings and what they are. It opens a sheet
 * from the bottom. The native dialog keeps focus inside, closes on Escape and returns focus.
 */
export function SettingsSheet(props: OptionsProps & { onReset: () => void; children?: ReactNode }) {
  const { options, values, onChange, onReset, children } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const summary = options
    .map((o) => summaryOf(o, values[o.id] ?? o.default))
    .filter((text) => text !== undefined);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className="flex min-h-control-md w-full cursor-pointer items-center gap-md bg-surface-secondary px-md py-sm text-left"
        onClick={() => dialog.current?.showModal()}
        data-settings-open
      >
        <Icon name="tune" size={20} className="shrink-0 text-on-surface-secondary" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-label-lg text-on-surface">Settings</span>
          {summary.length > 0 && (
            <span className="truncate text-body-sm text-on-surface-secondary">
              {summary.join(' · ')}
            </span>
          )}
        </span>
        <span className="text-label-lg text-primary">Change</span>
      </button>
      {/* A press on the dialog itself is a press on the backdrop: the content fills the dialog. */}
      {/* eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions, jsx-a11y-x/click-events-have-key-events -- Escape and Done close it too */}
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="cdt-sheet"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center justify-between gap-md border-b border-border px-md py-sm">
            <h3 id={titleId} className="text-title-lg text-on-surface">
              Settings
            </h3>
            <button
              type="button"
              className={buttonClass('secondary', 'sm')}
              onClick={() => dialog.current?.close()}
            >
              Done
            </button>
          </div>
          <div className="overflow-y-auto overscroll-contain">
            {children}
            <OptionsList options={options} values={values} onChange={onChange} />
            <div className="border-t border-border px-xs py-sm">
              <ResetOptions options={options} values={values} onReset={onReset} />
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}

/** A labelled dropdown in the action bar of a workspace that has its own layout. */
export function BarSelect(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <span className="inline-flex max-w-full items-center gap-sm">
      <label htmlFor={id} className="text-label-md text-on-surface-secondary">
        {props.label}
      </label>
      <Select id={id} value={props.value} onChange={(e) => props.onChange(e.target.value)}>
        {props.children}
      </Select>
    </span>
  );
}
