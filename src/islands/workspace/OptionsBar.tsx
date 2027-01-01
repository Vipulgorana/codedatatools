/** The options of a tool: one row on a wide screen, a Settings sheet on a phone (ADR-061). */
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { buttonClass } from '../../components/ui/variants';
import type { IconName } from '../../icons/material-symbols';
import { useRoomy } from './hooks';
import { Icon } from './Icon';

export type OptionValue = string | number | boolean;

interface OptionBase {
  id: string;
  /** Short enough for one row: aim for three words or fewer, and put the rest in `hint`. */
  label: string;
  /** One sentence on what the option does, for people who see it for the first time. */
  hint?: string;
  /** The tab of the side panel that holds it, for tools with more settings than fit one screen. */
  tab?: string;
  /** What people come to this tool to set. It comes first, and a phone shows it on the page. */
  isMain?: boolean;
  /** Has no effect until another option is set. It keeps its place, so that nothing jumps. */
  isOff?: boolean;
}
export type SelectOption = OptionBase & {
  type: 'select';
  default: string;
  choices: readonly { value: string; label: string; hint?: string; icon?: IconName }[];
  /** Every choice in view as a small button. Its hint shows on hover and focus. */
  buttons?: boolean;
  /** Another option decides instead, so no button is marked. */
  isIdle?: boolean;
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
  /** Stands behind the field, for example "KB". */
  unit?: string;
  /** Common values, one press each. */
  quick?: readonly number[];
  /** Common values that say what they are for, as larger buttons. */
  tiles?: readonly { value: number; title: string; note: string }[];
  /** 0 means "not set": the field is then empty and shows this instead. */
  blank?: string;
  /** Neighbours with the same heading share one row, for example width and height. */
  heading?: string;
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
 * Shows a short explanation next to what it wraps: on hover, on keyboard focus, and on a press of the
 * info button. It stays open while the pointer is on the text and closes with Escape (WCAG 1.4.13).
 */
function Tip({
  id,
  text,
  side = 'top',
  className = '',
  children,
}: {
  id: string;
  text: string | undefined;
  /** `left` keeps the settings below it in view. */
  side?: 'top' | 'left';
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const tip = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!open || !tip.current || !ref.current) return;
    const el = tip.current;
    const at = ref.current.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    const wide = document.documentElement.clientWidth;
    const beside = side === 'left' && at.left - box.width >= 8;
    const left = beside ? at.left - box.width : at.left + at.width / 2 - box.width / 2;
    const above = at.top - box.height >= 8;
    const top = beside
      ? at.top + at.height / 2 - box.height / 2
      : above
        ? at.top - box.height
        : at.bottom;
    // CSSOM: allowed by CSP
    el.style.left = `${Math.round(Math.max(8, Math.min(left, wide - box.width - 8)))}px`;
    el.style.top = `${Math.round(Math.max(8, Math.min(top, window.innerHeight - box.height - 8)))}px`;
  }, [open, side]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && close();
    const onDown = (e: PointerEvent) => {
      if (ref.current && !e.composedPath().includes(ref.current)) close();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    window.addEventListener('scroll', close, { capture: true, passive: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
      window.removeEventListener('scroll', close, { capture: true });
    };
  }, [open]);

  if (!text) return children;
  return (
    // eslint-disable-next-line jsx-a11y-x/click-events-have-key-events, jsx-a11y-x/no-static-element-interactions -- the info button inside sends the click
    <span
      ref={ref}
      className={`inline-flex ${className}`}
      onClick={(e) => (e.target as Element).closest('[data-explains]') && setOpen(true)}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(false)}
      onFocus={(e) => e.target.matches(':focus-visible') && setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      <span ref={tip} id={id} role="tooltip" hidden={!open} className="cdt-tip">
        <span>{text}</span>
      </span>
    </span>
  );
}

/** The name of an option with an info button. Pointing at either one explains the option. */
function Hinted({
  id,
  label,
  text,
  children,
}: {
  id: string;
  label: string;
  text: string | undefined;
  children?: ReactNode;
}) {
  if (!text) return children;
  return (
    <Tip id={id} text={text} side={children ? 'left' : 'top'} className="items-center">
      {children}
      <button
        type="button"
        aria-label={`About ${label}`}
        aria-describedby={id}
        className="inline-flex size-6 shrink-0 cursor-help items-center justify-center rounded-full text-on-surface-secondary hover:text-on-surface pointer-coarse:size-11"
        data-explains
      >
        <Icon name="info" size={16} />
      </button>
    </Tip>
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

function NumberField(props: {
  option: NumberOption;
  controlId: string;
  describedBy: string | undefined;
  value: number;
  onChange: OptionsProps['onChange'];
}) {
  const { option: o, controlId, describedBy, value, onChange } = props;
  /** What is being typed, for example "0." or nothing: the last whole number counts until then. */
  const [typed, setTyped] = useState<string>();
  const isBlank = o.blank !== undefined && value === 0;
  return (
    <span className="inline-flex shrink-0 items-center gap-sm">
      <input
        id={controlId}
        aria-describedby={describedBy}
        type="number"
        min={o.blank === undefined ? o.min : 0}
        max={o.max}
        step={o.step ?? 1}
        disabled={o.isOff}
        placeholder={o.blank}
        className={`cdt-field font-mono tabular-nums ${o.isMain ? 'cdt-main-field' : 'w-20'}`}
        value={typed ?? (isBlank ? '' : value)}
        onChange={(e) => {
          const parsed =
            (o.step ?? 1) < 1
              ? Number.parseFloat(e.target.value)
              : Number.parseInt(e.target.value, 10);
          const isNone = Number.isNaN(parsed);
          if (isNone || (o.step ?? 1) < 1) setTyped(e.target.value);
          else setTyped(undefined);
          if (!isNone) onChange(o.id, parsed, true);
          else if (o.blank !== undefined) onChange(o.id, 0, true);
        }}
        onBlur={() => setTyped(undefined)}
      />
      {o.unit && <span className="text-label-md text-on-surface-secondary">{o.unit}</span>}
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
        disabled={o.isOff}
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
      <NumberField
        option={o}
        controlId={controlId}
        describedBy={describedBy}
        value={Number(value)}
        onChange={onChange}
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

/** Every choice as a button, with a picture above its name where there is one. */
function Choices({
  option: o,
  value,
  onChange,
}: {
  option: SelectOption;
  value: OptionValue | undefined;
  onChange: OptionsProps['onChange'];
}) {
  const name = useId();
  const chosen = o.isIdle ? undefined : o.choices.find((c) => c.value === (value ?? o.default));
  const hasIcons = o.choices.some((c) => c.icon);
  return (
    <fieldset className="flex w-full min-w-0 flex-col">
      <legend className={hasIcons ? 'sr-only' : 'pb-sm text-label-lg text-on-surface'}>
        {o.label}
      </legend>
      <div className={o.choices.length % 3 === 0 ? 'cdt-choices' : 'cdt-choices grid-cols-2!'}>
        {o.choices.map((c) => (
          <Tip key={c.value} id={`${name}${c.value}`} text={c.hint}>
            <label className="cdt-choice" data-tile={c.icon ? '' : undefined}>
              <input
                type="radio"
                name={name}
                value={c.value}
                className="sr-only"
                aria-describedby={c.hint && `${name}${c.value}`}
                checked={chosen === c}
                onChange={() => onChange(o.id, c.value)}
              />
              {c.icon && (
                <Icon name={c.icon} size={20} className={c.value === 'hbar' ? 'rotate-90' : ''} />
              )}
              {c.label}
            </label>
          </Tip>
        ))}
      </div>
      {/* Fingers cannot point: there the chosen one is explained in words. */}
      {chosen?.hint && (
        <p className="pt-xs text-body-sm text-on-surface-secondary [@media(min-width:1024px)_and_(max-height:839.98px)_and_(pointer:fine)]:hidden">
          {chosen.hint}
        </p>
      )}
    </fieldset>
  );
}

/** A heading with one large field, or two that belong together, and the common values as buttons. */
function MainNumbers({
  options,
  uid,
  values,
  onChange,
}: Omit<OptionsProps, 'options'> & { options: readonly NumberOption[]; uid: string }) {
  const [first] = options;
  if (!first) return null;
  const isPair = options.length > 1;
  const heading = first.heading ?? first.label;
  const field = (o: NumberOption) => (
    <NumberField
      option={o}
      controlId={uid + o.id}
      describedBy={o.hint && `${uid}${o.id}-hint`}
      value={Number(values[o.id] ?? o.default)}
      onChange={onChange}
    />
  );
  return (
    <div
      className="flex flex-col gap-sm"
      role={isPair ? 'group' : undefined}
      aria-label={isPair ? heading : undefined}
    >
      {isPair ? (
        <>
          <span aria-hidden="true" className="text-label-lg text-on-surface">
            {heading}
          </span>
          <div className="flex items-end gap-sm">
            {options.map((o) => (
              <span key={o.id} className="flex flex-col gap-xs">
                <label htmlFor={uid + o.id} className="text-body-sm text-on-surface-secondary">
                  {o.label}
                </label>
                {field(o)}
              </span>
            ))}
          </div>
        </>
      ) : (
        <>
          <label htmlFor={uid + first.id} className="text-label-lg text-on-surface">
            {first.label}
          </label>
          {first.hint && (
            <span
              id={`${uid}${first.id}-hint`}
              className="-mt-xs text-body-sm text-on-surface-secondary"
            >
              {first.hint}
            </span>
          )}
          <div className="cdt-main-row flex items-center">{field(first)}</div>
        </>
      )}
      {first.tiles && (
        <div
          role="group"
          aria-label={`Common values for ${heading}`}
          className="grid grid-cols-2 gap-xs"
        >
          {first.tiles.map((tile) => (
            <button
              key={tile.title}
              type="button"
              aria-pressed={values[first.id] === tile.value}
              className="flex cursor-pointer flex-col items-start rounded-base border border-border-input bg-surface px-sm py-xs text-left text-on-surface hover:bg-surface-secondary aria-pressed:border-primary aria-pressed:bg-primary-container"
              onClick={() => onChange(first.id, tile.value)}
            >
              <b className="text-label-md">{tile.title}</b>
              <span className="text-body-sm text-on-surface-secondary">{tile.note}</span>
            </button>
          ))}
        </div>
      )}
      {first.quick && (
        <div role="group" aria-label={`Common values for ${heading}`} className="flex gap-xs">
          {first.quick.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={values[first.id] === n}
              className="cdt-quick"
              onClick={() => onChange(first.id, n)}
            >
              {n}
              {first.unit && <span className="sr-only"> {first.unit}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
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
    o.hint && <Hinted id={`${uid}${o.id}-hint`} label={o.label} text={o.hint} />;
  return (
    <div
      role="group"
      aria-label="Options"
      className="flex min-w-0 flex-wrap items-center gap-x-lg gap-y-xs px-md py-xs"
      data-options
    >
      {fields.map((o) =>
        o.type === 'select' && o.segmented ? (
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
 * Wide screens, from three options: a column joined to the editors, one option under the other.
 * `fitEditors`: as tall as the editors beside it. Tools with many settings sort them into tabs, so
 * that none is below the screen.
 */
export function OptionsPanel({
  options,
  values,
  onChange,
  onReset,
  fitEditors = false,
  extra,
  next,
}: OptionsProps & {
  onReset: () => void;
  fitEditors?: boolean;
  /** Settings that depend on the visitor's data, at the start of one of the tabs. */
  extra?: { tab: string; node: ReactNode } | undefined;
  /** Shown below the settings where there is room. */
  next?: ReactNode;
}) {
  const uid = useId();
  const tabs = [...new Set(options.flatMap((o) => o.tab ?? []))];
  const [chosen, setChosen] = useState(tabs[0]);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const shown = options.filter((o) => o.tab === undefined || o.tab === chosen);
  const fields = shown.filter((o) => o.type !== 'checkbox');
  const switches = shown.filter((o) => o.type === 'checkbox');
  const isRoomy = useRoomy();
  /** The explanation in view, below the setting. */
  const hint = (o: OptionField) =>
    isRoomy &&
    o.hint && (
      <p id={`${uid}${o.id}-hint`} className="text-body-sm text-on-surface-secondary">
        {o.hint}
      </p>
    );
  const name = (o: OptionField) => (
    <Hinted id={`${uid}${o.id}-hint`} label={o.label} text={isRoomy ? undefined : o.hint}>
      <label htmlFor={uid + o.id} className="text-label-md text-on-surface">
        {o.label}
      </label>
    </Hinted>
  );
  const move = (from: string, key: string) => {
    const i = tabs.indexOf(from);
    const to =
      key === 'ArrowRight'
        ? tabs[(i + 1) % tabs.length]
        : key === 'ArrowLeft'
          ? tabs[(i + tabs.length - 1) % tabs.length]
          : key === 'Home'
            ? tabs[0]
            : key === 'End'
              ? tabs.at(-1)
              : undefined;
    if (to === undefined) return false;
    setChosen(to);
    refs.current[to]?.focus();
    return true;
  };
  return (
    <div role="group" aria-label="Options" className="cdt-panel" data-options>
      <div className="flex min-h-control-md items-center gap-xs border-b border-border bg-surface-secondary pr-xs pl-md">
        {tabs.length > 1 ? (
          <div role="tablist" aria-label="Settings" className="-ml-sm flex flex-1 self-stretch">
            {tabs.map((tab) => (
              <button
                key={tab}
                ref={(el) => {
                  refs.current[tab] = el;
                }}
                type="button"
                role="tab"
                id={`${uid}tab-${tab}`}
                aria-selected={tab === chosen}
                aria-controls={`${uid}panel`}
                tabIndex={tab === chosen ? 0 : -1}
                className="cdt-tab"
                onClick={() => setChosen(tab)}
                onKeyDown={(e) => move(tab, e.key) && e.preventDefault()}
              >
                {tab}
              </button>
            ))}
          </div>
        ) : (
          <>
            <Icon name="tune" size={16} className="text-on-surface-secondary" />
            <span className="flex-1 text-label-md text-on-surface">Settings</span>
          </>
        )}
        <ResetOptions options={options} values={values} onReset={onReset} short={tabs.length > 3} />
      </div>
      <div
        className="relative flex-1"
        {...(tabs.length > 1 && {
          id: `${uid}panel`,
          role: 'tabpanel',
          'aria-labelledby': `${uid}tab-${chosen}`,
        })}
      >
        <div className={`flex flex-col ${fitEditors ? 'absolute inset-0 overflow-y-auto' : ''}`}>
          {extra && extra.tab === chosen && (
            <div className="border-b border-border p-md empty:hidden">{extra.node}</div>
          )}
          <div className="flex flex-col gap-sm p-md empty:hidden">
            {fields.map((o) =>
              o.type === 'select' && o.buttons ? (
                <Choices key={o.id} option={o} value={values[o.id]} onChange={onChange} />
              ) : (
                <div key={o.id} className="flex flex-col gap-xs">
                  <div
                    className={
                      isWide(o)
                        ? 'flex flex-col gap-xs'
                        : 'flex items-center justify-between gap-sm'
                    }
                  >
                    {name(o)}
                    <Field
                      option={o}
                      controlId={uid + o.id}
                      describedBy={o.hint && `${uid}${o.id}-hint`}
                      value={values[o.id]}
                      onChange={onChange}
                    />
                  </div>
                  {hint(o)}
                </div>
              ),
            )}
          </div>
          {switches.length > 0 && (
            <div
              className={`flex flex-col gap-sm p-md ${fields.length > 0 ? 'border-t border-border' : ''}`}
            >
              {switches.map((o) => (
                <div key={o.id} className="flex flex-col gap-xs">
                  <span className="flex min-h-6 items-center justify-between gap-sm">
                    {name(o)}
                    <input
                      id={uid + o.id}
                      type="checkbox"
                      className="cdt-switch"
                      aria-describedby={o.hint && `${uid}${o.id}-hint`}
                      checked={(values[o.id] ?? o.default) === true}
                      onChange={(e) => onChange(o.id, e.target.checked)}
                    />
                  </span>
                  {hint(o)}
                </div>
              ))}
            </div>
          )}
          {next && <div className="cdt-next">{next}</div>}
        </div>
      </div>
    </div>
  );
}

/** Neighbours with the same heading become one row. */
function rowsOf(options: readonly OptionField[]): (OptionField | NumberOption[])[] {
  const rows: (OptionField | NumberOption[])[] = [];
  for (const o of options) {
    const last = rows.at(-1);
    if (o.type !== 'number' || !o.isMain) rows.push(o);
    else if (Array.isArray(last) && o.heading && last[0]?.heading === o.heading) last.push(o);
    else rows.push([o]);
  }
  return rows;
}

/**
 * One option per line. On a phone its explanation is in view; `compact`, for the column of a file
 * tool on a wide screen, opens it from the info button instead, so that all options fit the screen.
 */
export function OptionsList({
  options,
  values,
  onChange,
  compact = false,
}: OptionsProps & { compact?: boolean }) {
  const uid = useId();
  return (
    <div className="flex flex-col divide-y divide-border" data-options>
      {rowsOf(options).map((o) => {
        if (Array.isArray(o))
          return (
            <div key={o[0]?.id} className="px-md py-md">
              <MainNumbers options={o} uid={uid} values={values} onChange={onChange} />
            </div>
          );
        if (o.type === 'select' && o.buttons)
          return (
            <div key={o.id} className="px-md py-md">
              <Choices option={o} value={values[o.id]} onChange={onChange} />
            </div>
          );
        const hintId = `${uid}${o.id}-hint`;
        const label = <label htmlFor={uid + o.id}>{o.label}</label>;
        const name = compact ? (
          <span className="flex min-w-0 items-center text-label-lg text-on-surface">
            {o.hint ? (
              <Hinted id={hintId} label={o.label} text={o.hint}>
                {label}
              </Hinted>
            ) : (
              label
            )}
          </span>
        ) : (
          <span className="flex min-w-0 flex-1 basis-28 flex-col text-label-lg text-on-surface">
            {label}
          </span>
        );
        const below = !compact && o.hint && (
          <span id={hintId} className="basis-full text-body-sm text-on-surface-secondary">
            {o.hint}
          </span>
        );
        const row = `flex flex-wrap items-center justify-between gap-x-md gap-y-xs px-md ${compact && options.length > 6 ? 'py-xs' : 'py-sm'}`;
        return o.type === 'checkbox' ? (
          <div key={o.id} className={row}>
            {name}
            <input
              id={uid + o.id}
              type="checkbox"
              className="cdt-switch"
              aria-describedby={o.hint && hintId}
              checked={(values[o.id] ?? o.default) === true}
              onChange={(e) => onChange(o.id, e.target.checked)}
            />
            {below}
          </div>
        ) : (
          // A control too wide to sit beside its name moves below it instead of covering it.
          <div key={o.id} className={`${row} flex-wrap ${compact ? 'gap-y-xs' : ''}`}>
            {name}
            <Field
              option={o}
              controlId={uid + o.id}
              describedBy={o.hint && hintId}
              value={values[o.id]}
              onChange={onChange}
            />
            {below}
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
  short = false,
}: Omit<OptionsProps, 'onChange'> & { onReset: () => void; short?: boolean }) {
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
      <span className={short ? 'sr-only' : undefined}>Reset</span>
      <span className="sr-only"> options</span>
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
  return `${o.label} ${value}${o.type === 'number' && o.unit ? ` ${o.unit}` : ''}`;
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
