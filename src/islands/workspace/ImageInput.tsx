/** The ways to get image files into an image tool: a button, a drop and a paste (ADR-062). */
import { useEffect, useEffectEvent, useRef, useState, type ReactNode, type RefObject } from 'react';
import { buttonClass } from '../../components/ui/variants';
import type { IconName } from '../../icons/material-symbols';
import { Icon } from './Icon';
import { IMAGE_ACCEPT } from './imageCanvas';

/** The button and its hidden file field. */
export function ChooseButton({
  label,
  multiple,
  onFiles,
  buttonRef,
  accept = IMAGE_ACCEPT,
}: {
  label: string;
  multiple: boolean;
  /** File types for the dialog of the browser. */
  accept?: string;
  onFiles: (files: File[]) => void;
  buttonRef?: RefObject<HTMLButtonElement | null>;
}) {
  const field = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`${buttonClass('primary', 'md')} max-sm:grow`}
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

/** Takes files that are dropped on its content, or pasted anywhere outside a field. */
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
  useEffect(() => {
    const listener = (e: ClipboardEvent) => paste(e);
    document.addEventListener('paste', listener);
    return () => document.removeEventListener('paste', listener);
  }, []);
  return (
    // Dropping is an extra for the mouse. The button does the same from the keyboard.
    <div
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
export function FileHint(props: { icon: IconName; title: string; text: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-sm p-xl text-center">
      <Icon name={props.icon} size={40} className="text-on-surface-muted" />
      <p className="text-title-md text-on-surface">{props.title}</p>
      <p className="text-body-sm text-on-surface-secondary">{props.text}</p>
    </div>
  );
}

export const DropHint = ({ several }: { several: boolean }) => (
  <FileHint
    icon="image"
    title={several ? 'Drop images here' : 'Drop an image here'}
    text="You can also paste one from the clipboard. PNG, JPEG, WebP, GIF, AVIF, BMP and ICO work."
  />
);
