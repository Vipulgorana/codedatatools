/** Small presentational pieces of the workspace (no processing logic). */
import { flushSync } from 'react-dom';
import {
  useEffect,
  useRef,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import type { Diagnostic } from '../../workspace/contracts';
import type { Handover } from '../../workspace/handover';
import type { IconName } from '../../icons/material-symbols';
import {
  badgeTones,
  buttonClass,
  statusTones,
  type ButtonVariant,
  type StatusTone,
} from '../../components/ui/variants';
import { Icon } from './Icon';

export function ToolbarButton(props: {
  icon: IconName;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  /** Why the button is unavailable (announced to assistive tech). */
  reason?: string;
  pressed?: boolean;
  variant?: ButtonVariant;
  /** Icon only at 1024–1279 px, where two panels leave no room for every label. */
  compact?: boolean;
  /** Icon only below 640 px, where the main actions share one row. */
  iconOnPhone?: boolean;
  /** Left out below 640 px, for actions that change nothing on a phone. */
  hideOnPhone?: boolean;
  /** Closes the menu it sits in, so that what it opens is in view. */
  closesMenu?: boolean;
}) {
  const { icon, children, onClick, disabled, reason, pressed, variant = 'ghost', compact } = props;
  return (
    <button
      type="button"
      className={`${buttonClass(variant, 'sm')} ${props.hideOnPhone ? 'max-sm:hidden' : ''}`}
      aria-disabled={disabled ? 'true' : undefined}
      aria-pressed={pressed}
      data-closes-menu={props.closesMenu ? '' : undefined}
      title={(compact || props.iconOnPhone) && typeof children === 'string' ? children : undefined}
      onClick={() => {
        if (!disabled) onClick();
      }}
    >
      <Icon name={icon} size={16} />
      <span
        className={
          compact ? 'lg:@max-[44rem]:sr-only' : props.iconOnPhone ? 'max-sm:sr-only' : undefined
        }
      >
        {children}
      </span>
      {disabled && reason && <span className="sr-only"> (unavailable: {reason})</span>}
    </button>
  );
}

/** Starts over with an empty workspace, at the end of its action bar. */
export function ResetButton(props: { onClick: () => void; className?: string | undefined }) {
  return (
    <button
      type="button"
      className={`${buttonClass('ghost', 'sm')} ml-auto ${props.className ?? ''}`}
      onClick={props.onClick}
    >
      <Icon name="restart_alt" size={16} />
      Reset
    </button>
  );
}

export function Message(props: {
  tone: StatusTone;
  /** Left out when the one sentence inside says it all. */
  title?: string | undefined;
  role?: 'alert' | 'status';
  children?: ReactNode;
  actions?: ReactNode;
}) {
  const { box, icon } = statusTones[props.tone];
  return (
    <div
      role={props.role}
      className={`flex flex-wrap items-start gap-md rounded-md border border-border px-md py-sm ${box}`}
    >
      <Icon name={icon} size={20} className="mt-0.5 shrink-0" />
      <div className="flex min-w-[min(100%,18rem)] flex-1 flex-col gap-xs wrap-anywhere">
        {props.title && <p className="text-title-md">{props.title}</p>}
        {props.children && <div className="text-body-sm">{props.children}</div>}
      </div>
      {props.actions && <div className="flex flex-wrap items-center gap-sm">{props.actions}</div>}
    </div>
  );
}

/**
 * Says where the text came from when the browser extension opened the page, or that it did not
 * arrive (ADR-100). It goes away with the text, or as soon as there is one.
 */
export function SelectionNote(props: {
  selection: Handover['selection'];
  isEmpty: boolean;
  onClear: () => void;
  /** Space around the line where its parent has none. */
  className?: string;
}) {
  const { selection, isEmpty, onClear } = props;
  const filled = selection === 'filled' && !isEmpty;
  const unread = selection === 'unread' && isEmpty;
  return (
    <div
      role="status"
      data-selection={filled ? 'filled' : unread ? 'unread' : undefined}
      className={
        filled || unread
          ? `flex flex-wrap items-center gap-x-sm text-label-md text-on-surface-secondary ${props.className ?? ''}`
          : 'sr-only'
      }
    >
      {filled && (
        <>
          <span>Filled in from the text you selected.</span>
          <button
            type="button"
            className="min-h-control cursor-pointer rounded-sm text-primary underline-offset-2 hover:underline"
            onClick={onClear}
          >
            Clear
          </button>
        </>
      )}
      {unread && (
        <>
          <Icon name="warning" size={18} className="shrink-0 text-warning-fg" />
          <span>The selected text could not be read. Copy it and paste it here.</span>
        </>
      )}
    </div>
  );
}

/** The notes inside a message: one as a plain sentence, several as a list. */
export function NoteList(props: {
  notes: Diagnostic[];
  onJump: (note: Diagnostic) => void;
  /** A list even for one note, under a title that announces a list. */
  asList?: boolean;
  /** For screen readers, before a single note whose tone only the color shows. */
  hidden?: string;
}) {
  const { notes, onJump, asList, hidden } = props;
  const body = (note: Diagnostic) => (
    <>
      {note.message} {/* A note at the very start is about the whole input. */}
      {note.offset > 0 && (
        <button type="button" className="underline" onClick={() => onJump(note)}>
          Line {note.line}, col {note.column}
        </button>
      )}
    </>
  );
  const [first] = notes;
  if (first && notes.length === 1 && !asList)
    return (
      <p className="mt-0.5">
        {hidden && <span className="sr-only">{hidden}</span>}
        {body(first)}
      </p>
    );
  return (
    <ul className="list-disc pl-lg">
      {notes.map((note, i) => (
        <li key={`${note.code}-${i}`}>{body(note)}</li>
      ))}
    </ul>
  );
}

/**
 * Polite live region for messages that come and go. It stays in the page while empty, because
 * screen readers only announce changes inside a region that already exists (WCAG 4.1.3, ARIA22).
 */
export function StatusRegion({ children }: { children: ReactNode }) {
  return (
    <div role="status" aria-atomic="false" className="flex flex-col gap-md empty:sr-only">
      {children}
    </div>
  );
}

/** Announces results that are shown elsewhere in a block that is not always rendered. */
export function Announcer({ message }: { message: string }) {
  return (
    <p role="status" className="sr-only" data-announcer>
      {message}
    </p>
  );
}

/** The state of a workspace in its status bar. */
export function StateBadge({ status, text }: { status: string; text: string }) {
  const tone =
    status === 'success'
      ? 'success'
      : status === 'invalid' || status === 'failed'
        ? 'error'
        : status === 'cancelled'
          ? 'warning'
          : 'neutral';
  const icon = {
    success: 'check_circle',
    error: 'error',
    warning: 'warning',
    neutral: 'info',
  } as const;
  return (
    <span
      className={`inline-flex items-center gap-xs rounded-sm border px-sm py-xs font-sans text-label-sm ${badgeTones[tone]}`}
      data-badge
    >
      <Icon name={icon[tone]} size={14} />
      {text}
    </span>
  );
}

/** Marks results that no longer match the input (ARCHITECTURE.md §5.2). */
export function StaleBadge() {
  return (
    <span
      className={`rounded-sm border px-xs text-label-sm ${badgeTones.warning}`}
      data-stale-badge
    >
      Out of date
    </span>
  );
}

/** Moves focus to the main action when the focused control is about to disappear (WCAG 2.4.3). */
export function focusMainAction(): void {
  window.requestAnimationFrame(() =>
    document.querySelector<HTMLElement>('[data-workspace] [data-action="process"]')?.focus(),
  );
}

const VIEWPORT_MARGIN = 8;

/**
 * Toolbar popover. Escape closes it and returns focus, so it cannot cover the focused control.
 * Pressing anywhere outside closes it too: on a phone there is no Escape key. When its toolbar
 * wraps, the panel can start near either edge of the page, so it is moved back into view.
 */
export function Disclosure(props: {
  label: ReactNode;
  variant: ButtonVariant;
  className?: string;
  panelClassName: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const close = () => {
    if (ref.current) ref.current.open = false;
  };
  useEffect(() => {
    const onPointerDown = (e: globalThis.PointerEvent) => {
      if (ref.current?.open && !e.composedPath().includes(ref.current)) ref.current.open = false;
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);
  function keepInView() {
    const panel = panelRef.current;
    if (!panel || !ref.current?.open) return;
    panel.style.translate = ''; // CSSOM: allowed by CSP
    const { left, right } = panel.getBoundingClientRect();
    const overRight = Math.max(0, right - (document.documentElement.clientWidth - VIEWPORT_MARGIN));
    const shift = Math.max(VIEWPORT_MARGIN - left, -overRight);
    if (shift !== 0) panel.style.translate = `${Math.round(shift)}px 0`;
  }
  return (
    // The handlers only add closing behaviour to a native, keyboard-operable <details>.
    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions
    <details
      ref={ref}
      onToggle={keepInView}
      className={`relative ${props.className ?? ''}`}
      onKeyDown={(e: KeyboardEvent<HTMLDetailsElement>) => {
        if (e.key !== 'Escape' || !ref.current?.open) return;
        close();
        ref.current.querySelector('summary')?.focus();
      }}
      onBlur={(e: FocusEvent<HTMLDetailsElement>) => {
        // Safari does not focus a pressed button but the element around the menu (<main>). Closing
        // then would take the button away before its click arrives.
        const next = e.relatedTarget;
        if (next && !e.currentTarget.contains(next) && !next.contains(e.currentTarget)) close();
      }}
    >
      <summary className={`${buttonClass(props.variant, 'sm')} list-none`}>{props.label}</summary>
      {/* eslint-disable-next-line jsx-a11y-x/click-events-have-key-events, jsx-a11y-x/no-static-element-interactions -- the buttons inside send the click */}
      <div
        ref={panelRef}
        onClick={(e) => {
          if ((e.target as Element).closest('[data-closes-menu]')) close();
        }}
        className={`absolute z-10 mt-xs rounded-md border border-border bg-surface shadow-overlay ${props.panelClassName}`}
      >
        {props.children}
      </div>
    </details>
  );
}

const PRESETS = [50, 30, 70] as const;
export const SPLIT_MIN = 25;
export const SPLIT_MAX = 75;

/**
 * Window-splitter (WAI-ARIA APG). Keyboard: ←/→ ±5, Home/End = min/max, Enter = reset 50/50.
 * Pointer: drag, OR a plain click cycles 50 → 30 → 70 (the single-pointer alternative required by
 * WCAG 2.5.7 Dragging Movements).
 */
export function SplitSeparator(props: {
  value: number;
  onChange: (value: number) => void;
  containerRef: RefObject<HTMLElement | null>;
}) {
  const { value, onChange, containerRef } = props;
  const drag = useRef<{ startX: number; moved: boolean } | null>(null);
  const clamp = (v: number) => Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, Math.round(v)));

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const next =
      e.key === 'ArrowLeft'
        ? value - 5
        : e.key === 'ArrowRight'
          ? value + 5
          : e.key === 'Home'
            ? SPLIT_MIN
            : e.key === 'End'
              ? SPLIT_MAX
              : e.key === 'Enter'
                ? 50
                : null;
    if (next === null) return;
    e.preventDefault();
    onChange(clamp(next));
  }
  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX, moved: false };
  }
  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    const box = containerRef.current?.getBoundingClientRect();
    if (!d || !box) return;
    if (Math.abs(e.clientX - d.startX) > 3) d.moved = true;
    if (d.moved) onChange(clamp(((e.clientX - box.left) / box.width) * 100));
  }
  function onPointerUp() {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved)
      onChange(
        PRESETS[(PRESETS.indexOf(value as (typeof PRESETS)[number]) + 1) % PRESETS.length] ?? 50,
      );
  }

  return (
    // A focusable separator with aria-valuenow is an interactive widget (APG "window splitter"); the
    // jsx-a11y rules do not model that role, hence the targeted disables.
    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize input and output panels"
      aria-valuenow={value}
      aria-valuemin={SPLIT_MIN}
      aria-valuemax={SPLIT_MAX}
      aria-valuetext={`Input ${value}%, output ${100 - value}%`}
      // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (drag.current = null)}
      // The 24×24 hit area in the middle meets WCAG 2.5.8 without widening the 8px gutter.
      className="group relative hidden cursor-col-resize touch-none items-stretch justify-center before:absolute before:top-1/2 before:left-1/2 before:z-1 before:size-6 before:-translate-1/2 lg:flex"
      data-split-separator
    >
      <span className="w-px bg-border-strong group-hover:bg-primary group-focus-visible:bg-primary" />
      <span className="absolute top-1/2 left-1/2 h-8 w-1.5 -translate-1/2 rounded-full bg-border-input group-hover:bg-primary group-focus-visible:bg-primary" />
    </div>
  );
}

export type PanelId = 'input' | 'output';

/** Input/Output tabs for narrow viewports (never side-by-side below lg). WAI-ARIA tabs pattern. */
export function PanelTabs(props: {
  active: PanelId;
  onChange: (id: PanelId) => void;
  inputLabel: string;
  outputLabel: string;
}) {
  const refs = useRef<Record<PanelId, HTMLButtonElement | null>>({ input: null, output: null });
  const order: PanelId[] = ['input', 'output'];

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    const i = order.indexOf(props.active);
    const next =
      e.key === 'ArrowRight'
        ? order[(i + 1) % order.length]
        : e.key === 'ArrowLeft'
          ? order[(i + order.length - 1) % order.length]
          : e.key === 'Home'
            ? 'input'
            : e.key === 'End'
              ? 'output'
              : undefined;
    if (!next) return;
    e.preventDefault();
    props.onChange(next);
    refs.current[next]?.focus();
  }
  const tab = (id: PanelId, label: string) => (
    <button
      key={id}
      ref={(el) => {
        refs.current[id] = el;
      }}
      role="tab"
      id={`ws-tab-${id}`}
      type="button"
      aria-selected={props.active === id}
      aria-controls={`ws-panel-${id}`}
      tabIndex={props.active === id ? 0 : -1}
      onClick={() => props.onChange(id)}
      onKeyDown={onKeyDown}
      className={`min-h-control-md flex-1 rounded-sm px-md py-sm text-label-md ${
        props.active === id
          ? 'border border-border bg-surface text-on-surface'
          : 'text-on-surface-secondary'
      }`}
    >
      {label}
    </button>
  );
  return (
    <div
      role="tablist"
      aria-label="Editor panels"
      className="flex rounded-md border border-border bg-surface-secondary p-xs lg:hidden"
    >
      {tab('input', props.inputLabel)}

      {tab('output', props.outputLabel)}
    </div>
  );
}

/** The same words everywhere. An empty tool has them in its middle, so not twice (global.css). */
export const LOCAL_PROCESSING_NOTE = 'No upload. Stays on your device.';

/** Shared workspace footer displaying local-only privacy notice and in-page data-handling anchor. */
export function WorkspaceFooter({ dataHandlingHref }: { dataHandlingHref?: string | undefined }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-sm text-body-sm text-on-surface-secondary">
      <p className="inline-flex items-center gap-xs" data-local-note>
        <Icon name="lock" size={16} />
        {LOCAL_PROCESSING_NOTE}
      </p>
      {dataHandlingHref && (
        <a
          href={dataHandlingHref}
          className="text-primary underline underline-offset-2 hover:text-primary-hover pointer-coarse:-my-1.5 pointer-coarse:py-1.5"
        >
          Limits and privacy
        </a>
      )}
    </div>
  );
}

/**
 * Hides or shows the settings. The pressed button goes away with them, so the focus moves to the
 * one that brings them back.
 */
export function toggleSettings(button: HTMLElement, toggle: () => void) {
  const workspace = button.closest('[data-workspace]');
  flushSync(toggle);
  workspace
    ?.querySelector<HTMLElement>(':is([data-settings-hide], [data-settings-show])')
    ?.focus({ preventScroll: true });
}

/** Gives the picture, the chart or the text the width of the settings beside it. */
export function SettingsToggle(props: {
  isHidden: boolean;
  onToggle: () => void;
  short?: boolean;
}) {
  const { isHidden } = props;
  return (
    <button
      type="button"
      className={buttonClass('secondary', 'sm')}
      aria-label={isHidden ? 'Show settings' : 'Hide settings'}
      data-settings-show={isHidden || undefined}
      title={props.short && !isHidden ? 'Hide settings' : undefined}
      onClick={(e) => toggleSettings(e.currentTarget, props.onToggle)}
    >
      <Icon name="tune" size={16} />
      {(isHidden || !props.short) && (isHidden ? 'Show settings' : 'Hide settings')}
    </button>
  );
}
