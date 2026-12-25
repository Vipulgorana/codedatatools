/**
 * Shared two-panel compare editor pair reused by `JsonDiff` and `TextDiff` (`template: 'compare'`).
 */
import type { RefObject } from 'react';
import { CodeEditor, type EditorHandle } from './CodeEditor';
import type { EditorLanguage } from './editor-languages';
import { ToolbarButton } from './parts';

export interface CompareEditorsProps {
  leftRef: RefObject<EditorHandle | null>;
  rightRef: RefObject<EditorHandle | null>;
  leftFileRef: RefObject<HTMLInputElement | null>;
  rightFileRef: RefObject<HTMLInputElement | null>;
  leftLabel: string;
  rightLabel: string;
  /** Used in the button names, for example "Upload left". */
  leftName?: string;
  rightName?: string;
  leftUploadAriaLabel: string;
  rightUploadAriaLabel: string;
  leftPlaceholder: string;
  rightPlaceholder: string;
  accept: string;
  language: EditorLanguage;
  wrap: boolean;
  dark: boolean;
  highlightMaxChars: number;
  onToggleWrap: () => void;
  onUpload: (target: 'left' | 'right', file: File | undefined) => void;
  onChange: () => void;
  onSubmit: () => void;
  /** Out of view, but still holding text and undo history. */
  hidden?: boolean;
  /** Marks the line of an error. */
  leftErrorOffset?: number | undefined;
  rightErrorOffset?: number | undefined;
}

export function CompareEditors(props: CompareEditorsProps) {
  const {
    leftRef,
    rightRef,
    leftFileRef,
    rightFileRef,
    leftLabel,
    rightLabel,
    leftName = 'Left',
    rightName = 'Right',
    leftUploadAriaLabel,
    rightUploadAriaLabel,
    leftPlaceholder,
    rightPlaceholder,
    accept,
    language,
    wrap,
    dark,
    highlightMaxChars,
    onToggleWrap,
    onUpload,
    onChange,
    onSubmit,
  } = props;

  return (
    <div className={props.hidden ? 'hidden' : 'grid grid-cols-1 gap-md lg:grid-cols-2'}>
      <div
        className="@container flex min-w-0 flex-col rounded-md border border-border bg-editor"
        data-panel="left"
      >
        <div className="flex flex-wrap items-center gap-xs rounded-t-md border-b border-border bg-surface-secondary px-sm py-xs">
          <span className="mr-auto text-label-md text-on-surface">{leftLabel}</span>
          <input
            ref={leftFileRef}
            type="file"
            aria-label={leftUploadAriaLabel}
            accept={accept}
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => onUpload('left', e.target.files?.[0])}
          />
          <ToolbarButton icon="upload" onClick={() => leftFileRef.current?.click()}>
            Upload <span className="max-sm:sr-only">{leftName}</span>
          </ToolbarButton>
          <ToolbarButton compact icon="delete" onClick={() => leftRef.current?.setText('')}>
            Clear <span className="max-sm:sr-only">{leftName}</span>
          </ToolbarButton>
        </div>
        <div className="h-[min(40dvh,340px)]">
          <CodeEditor
            ref={leftRef}
            label={leftLabel}
            language={language}
            wrap={wrap}
            dark={dark}
            placeholder={leftPlaceholder}
            highlightMaxChars={highlightMaxChars}
            onChange={onChange}
            onSubmit={onSubmit}
            errorOffset={props.leftErrorOffset}
          />
        </div>
      </div>

      <div
        className="@container flex min-w-0 flex-col rounded-md border border-border bg-editor"
        data-panel="right"
      >
        <div className="flex flex-wrap items-center gap-xs rounded-t-md border-b border-border bg-surface-secondary px-sm py-xs">
          <span className="mr-auto text-label-md text-on-surface">{rightLabel}</span>
          <input
            ref={rightFileRef}
            type="file"
            aria-label={rightUploadAriaLabel}
            accept={accept}
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => onUpload('right', e.target.files?.[0])}
          />
          <ToolbarButton icon="upload" onClick={() => rightFileRef.current?.click()}>
            Upload <span className="max-sm:sr-only">{rightName}</span>
          </ToolbarButton>
          <ToolbarButton compact icon="delete" onClick={() => rightRef.current?.setText('')}>
            Clear <span className="max-sm:sr-only">{rightName}</span>
          </ToolbarButton>
          <ToolbarButton compact icon="wrap_text" pressed={wrap} onClick={onToggleWrap}>
            <span className="max-sm:sr-only">Wrap</span>
          </ToolbarButton>
        </div>
        <div className="h-[min(40dvh,340px)]">
          <CodeEditor
            ref={rightRef}
            label={rightLabel}
            language={language}
            wrap={wrap}
            dark={dark}
            placeholder={rightPlaceholder}
            highlightMaxChars={highlightMaxChars}
            onChange={onChange}
            onSubmit={onSubmit}
            errorOffset={props.rightErrorOffset}
          />
        </div>
      </div>
    </div>
  );
}
