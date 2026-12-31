/** The ways to get image files into an image tool: a button, a drop and a paste (ADR-062). */
import { useEffect, useEffectEvent, useRef, useState, type ReactNode, type RefObject } from 'react';
import { buttonClass } from '../../components/ui/variants';
import type { IconName } from '../../icons/material-symbols';
import { takeFiles } from '../../workspace/handover';
import { Icon } from './Icon';
import { IMAGE_ACCEPT } from './imageCanvas';

/** The button and its hidden file field. */
export function ChooseButton({
  label,
  multiple,
  onFiles,
  buttonRef,
  accept = IMAGE_ACCEPT,
  isAgain = false,
}: {
  label: string;
  multiple: boolean;
  /** File types for the dialog of the browser. */
  accept?: string | undefined;
  onFiles: (files: File[]) => void;
  buttonRef?: RefObject<HTMLButtonElement | null>;
  /** There is a file already, so another button is the next step. */
  isAgain?: boolean;
}) {
  const field = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`${buttonClass(isAgain ? 'secondary' : 'primary', 'md')} max-sm:grow max-[22.5rem]:px-sm`}
        onClick={() => field.current?.click()}
        data-action="choose"
      >
        <Icon name="upload" size={18} />
        {label}
      </button>
      <input
        ref={field}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        aria-label={label}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = ''; // allows the same file again
          if (files.length) onFiles(files);
        }}
      />
    </>
  );
}

/**
 * Takes files that are dropped on its content, pasted anywhere outside a field, or handed over by
 * another tool.
 */
export function DropArea({
  onFiles,
  children,
  compact = false,
}: {
  onFiles: (files: File[]) => void;
  children: ReactNode;
  /** Only as tall as what it holds, for a chooser above the result. */
  compact?: boolean;
}) {
  const [over, setOver] = useState(false);
  const paste = useEffectEvent((e: ClipboardEvent) => {
    const files = [...(e.clipboardData?.files ?? [])];
    if (files.length === 0 || (e.target as Element | null)?.closest?.('input, textarea')) return;
    e.preventDefault();
    onFiles(files);
  });
  const area = useRef<HTMLDivElement>(null);
  const receive = useEffectEvent(() => {
    const given = takeFiles();
    if (!given) return;
    onFiles([...given.files]);
    // The button that was pressed is gone with the last tool.
    if (given.from)
      area.current
        ?.closest('[data-workspace]')
        ?.querySelector<HTMLElement>('[data-action="choose"]')
        ?.focus({ preventScroll: true });
  });
  useEffect(() => receive(), []);
  useEffect(() => {
    const listener = (e: ClipboardEvent) => paste(e);
    document.addEventListener('paste', listener);
    return () => document.removeEventListener('paste', listener);
  }, []);
  return (
    // Dropping is an extra for the mouse. The button does the same from the keyboard.
    <div
      ref={area}
      className={compact ? 'relative flex flex-col' : 'relative flex min-h-80 flex-1 flex-col'}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const files = [...e.dataTransfer.files];
        if (files.length) onFiles(files);
      }}
    >
      {children}
      {over && (
        <div className="pointer-events-none absolute inset-0 z-1 flex items-center justify-center border-2 border-dashed border-primary bg-surface/85 text-title-md">
          Drop to add
        </div>
      )}
    </div>
  );
}

/** The empty state of a tool that takes files. */
/** The same words in the same place on every empty tool. */
export const NoUpload = () => (
  <p className="mt-xs inline-flex items-center gap-xs rounded-full bg-success-container px-md py-xs text-body-sm text-on-success-container">
    <Icon name="lock" size={16} />
    No upload. Stays on your device.
  </p>
);

export function FileHint(props: {
  icon: IconName;
  title: string;
  text: string;
  /** Words for a button in the middle of the box, a second way to the toolbar's file button. */
  choose?: string;
}) {
  return (
    <div
      className="flex flex-1 flex-col items-center justify-center gap-sm p-xl text-center"
      data-file-hint
    >
      <span className="flex size-20 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
        <Icon name={props.icon} size={40} />
      </span>
      <p className="text-title-md text-on-surface">{props.title}</p>
      <p className="text-body-sm text-on-surface-secondary">{props.text}</p>
      <NoUpload />
      {props.choose && (
        // For the pointer only: keyboards and screen readers have the button in the toolbar.
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          data-drop-choose
          className={`${buttonClass('primary', 'md')} mt-sm min-h-12 px-xl`}
          onClick={(e) =>
            e.currentTarget
              .closest('[data-workspace]')
              ?.querySelector<HTMLInputElement>('input[type="file"]')
              ?.click()
          }
        >
          {props.choose}
        </button>
      )}
    </div>
  );
}

export const DropHint = ({ several, choose }: { several: boolean; choose?: boolean }) => (
  <FileHint
    {...(choose && { choose: several ? 'Browse for images' : 'Browse for an image' })}
    icon="image"
    title={several ? 'Drop images here' : 'Drop an image here'}
    text="You can also paste one from the clipboard. PNG, JPEG, WebP, GIF, AVIF, BMP and ICO work."
  />
);
