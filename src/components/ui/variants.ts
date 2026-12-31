/**
 * Shared class recipes for primitives (DESIGN.md §5). Plain strings — no runtime styling library.
 * States: hover, focus-visible (global outline), active, disabled ([disabled]/[aria-disabled]),
 * selected ([aria-pressed]/[aria-current]/[aria-selected]).
 */

const interactiveBase =
  'inline-flex items-center justify-center gap-xs rounded-base font-medium select-none ' +
  'transition-colors duration-100 ease-state cursor-pointer ' +
  'disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60';

export const buttonVariants = {
  primary:
    'bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-hover ' +
    'disabled:hover:bg-primary aria-disabled:hover:bg-primary',
  secondary:
    'bg-surface text-on-surface border border-border-input hover:bg-surface-secondary ' +
    'active:bg-surface-muted aria-pressed:bg-primary-container aria-pressed:text-on-primary-container',
  ghost:
    'bg-transparent text-on-surface-secondary hover:bg-surface-secondary hover:text-on-surface ' +
    'active:bg-surface-muted aria-pressed:bg-surface-muted aria-pressed:text-on-surface',
  /** The useful next step after the main one. */
  tonal:
    'bg-primary-container text-on-primary-container border border-primary/40 hover:border-primary',
  neutral:
    'bg-surface-muted text-on-surface border border-border-input hover:border-on-surface-secondary',
  /** Takes work away. */
  danger:
    'bg-error-container text-on-error-container border border-error-fg/30 hover:border-error-fg',
} as const;

/** Heights keep touch targets ≥ 32px visual / ≥ 24px hit area (WCAG 2.5.8); md is the default. */
export const buttonSizes = {
  sm: 'min-h-control px-sm text-label-md',
  md: 'min-h-control-md px-lg text-label-lg',
} as const;

export type ButtonVariant = keyof typeof buttonVariants;
export type ButtonSize = keyof typeof buttonSizes;

export function buttonClass(variant: ButtonVariant, size: ButtonSize): string {
  return `${interactiveBase} ${buttonVariants[variant]} ${buttonSizes[size]}`;
}

export const iconButtonClass =
  `${interactiveBase} size-control shrink-0 border border-border text-on-surface-secondary bg-surface ` +
  'hover:bg-surface-secondary hover:text-on-surface active:bg-surface-muted ' +
  'aria-pressed:bg-primary-container aria-pressed:text-on-primary-container';

/** Form controls use border-input (≥3:1 against all surfaces, DESIGN.md §6.1). */
export const fieldClass =
  'block w-full rounded-base border border-border-input bg-surface text-on-surface text-body-sm ' +
  'px-md py-sm placeholder:text-on-surface-muted ' +
  'focus-visible:border-primary disabled:bg-surface-muted disabled:cursor-not-allowed ' +
  'aria-invalid:border-error-fg';

export const badgeTones = {
  neutral: 'bg-surface-muted text-on-surface-secondary border-border',
  numeric:
    'bg-surface-muted text-on-surface-muted border-border font-mono text-mono-sm tabular-nums',
  info: 'bg-primary-container text-on-primary-container border-border',
  success: 'bg-success-container text-on-success-container border-border',
  warning: 'bg-warning-container text-on-warning-container border-border',
  error: 'bg-error-container text-on-error-container border-border',
} as const;
export type BadgeTone = keyof typeof badgeTones;

export const statusTones = {
  info: { box: 'bg-primary-container text-on-primary-container', icon: 'info' },
  success: { box: 'bg-success-container text-on-success-container', icon: 'check_circle' },
  warning: { box: 'bg-warning-container text-on-warning-container', icon: 'warning' },
  error: { box: 'bg-error-container text-on-error-container', icon: 'error' },
} as const;
export type StatusTone = keyof typeof statusTones;
