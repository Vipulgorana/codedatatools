/**
 * CodeMirror 6 editor (React wrapper). Mounted inside a SHADOW ROOT on purpose: style-mod only
 * uses constructable `adoptedStyleSheets` (CSSOM — allowed by CSP `style-src 'self'`) when the
 * root is a ShadowRoot; on the document root it injects a <style> element, which our CSP blocks
 * and a static site cannot nonce. CSS variables inherit into the shadow tree, so theming works.
 * (ADR-036.) User text lives only in the CodeMirror document — never persisted or sent anywhere.
 */
import { syntaxHighlighting } from '@codemirror/language';
import {
  Annotation,
  Compartment,
  EditorState,
  Prec,
  Transaction,
  type TransactionSpec,
  type Extension,
} from '@codemirror/state';
import {
  EditorView,
  drawSelection,
  Decoration,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  placeholder as cmPlaceholder,
  type ViewUpdate,
} from '@codemirror/view';
import {
  defaultKeymap,
  history,
  historyKeymap,
  redo,
  redoDepth,
  undo,
  undoDepth,
  isolateHistory,
} from '@codemirror/commands';
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import type { TextEdit } from '../../workspace/contracts';
import { getLanguageExtension, type EditorLanguage } from './editor-languages';
import { folding } from './editor-folding';
import { setMarks, textMarks, type TextMark } from './editor-marks';
import { cdtHighlight, cdtTheme } from './editor-theme';

/** The whole text was replaced, for example by a file. */
const loadedText = Annotation.define<boolean>();

/** What the editor reports after a change. */
type Change = Pick<ViewUpdate, 'state' | 'docChanged' | 'selectionSet' | 'transactions'>;

/**
 * Replaces the whole text. CodeMirror draws only the lines on the screen, but while an editor is
 * hidden or scrolled away it keeps every inserted line in its drawn part: with a file of some MB
 * the page hangs. A view that starts again from the new state draws a screenful (ADR-120).
 */
function replaceText(view: EditorView, report: (change: Change) => void, spec: TransactionSpec) {
  const transaction = view.state.update(spec);
  const { viewState } = view as unknown as { viewState?: { inView?: boolean } };
  if (viewState?.inView === true || transaction.newDoc.length < 100_000)
    return view.dispatch(transaction);
  view.setState(transaction.state);
  report({
    state: transaction.state,
    docChanged: transaction.docChanged,
    selectionSet: transaction.selection !== undefined,
    transactions: [transaction],
  });
}

export interface EditorHandle {
  /** Document text exactly as the engine receives it (line breaks normalised to "\n"). */
  getText(): string;
  /** Replaces the whole document (one undoable step in editable editors). */
  setText(text: string): void;
  /** Applies non-overlapping edits as ONE transaction (one undo step). */
  applyEdits(edits: readonly TextEdit[]): void;
  undo(): void;
  redo(): void;
  /** Moves the cursor to a UTF-16 offset, scrolls it into view and focuses the editor. */
  jumpTo(offset: number): void;
  focus(): void;
  /** Opens find (and replace, if the text can be edited) inside the editor. */
  openSearch(): void;
}

export interface CodeEditorProps {
  label: string;
  language: EditorLanguage;
  errorOffset?: number | undefined;
  /** Parts of the text to mark, in order and without overlap. */
  marks?: readonly TextMark[];
  readOnly?: boolean;
  wrap: boolean;
  dark: boolean;
  placeholder?: string;
  /** Above this many UTF-16 units syntax highlighting is dropped (ADR-023, provisional). */
  highlightMaxChars: number;
  /** Read-only editors: the text to show (controlled from outside). */
  value?: string;
  /** `loaded`: opened or pasted, not typed. */
  onChange?: (info: { length: number; loaded: boolean }) => void;
  onCursor?: (pos: { line: number; column: number }) => void;
  onHistory?: (h: { canUndo: boolean; canRedo: boolean }) => void;
  onSubmit?: () => void;
  onDegraded?: (degraded: boolean) => void;
  ref?: Ref<EditorHandle>;
}

export function CodeEditor({ ref, ...props }: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const callbacks = useRef(props);
  const wrapCompartment = useRef(new Compartment());
  const darkCompartment = useRef(new Compartment());
  const languageCompartment = useRef(new Compartment());
  const searchCompartment = useRef(new Compartment());
  const undoHistory = useRef(new Compartment());
  const diagnostic = useRef(new Compartment());
  const degraded = useRef(false);
  const report = useRef<(change: Change) => void>(() => undefined);
  function loadSearch() {
    void import('./editor-search')
      .then(({ openSearch }) => {
        if (viewRef.current) openSearch(viewRef.current, searchCompartment.current);
      })
      .catch(() => undefined); // offline: the next press tries again
  }
  // Initial configuration is captured once; later changes flow through the compartments below.
  const [init] = useState(() => ({
    label: props.label,
    language: props.language,
    readOnly: props.readOnly ?? false,
    placeholder: props.placeholder,
    value: props.value ?? '',
    wrap: props.wrap,
    dark: props.dark,
    highlightMaxChars: props.highlightMaxChars,
  }));

  useEffect(() => {
    callbacks.current = props;
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const shadow = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
    const mount = document.createElement('div');
    mount.style.height = '100%';
    shadow.append(mount);

    report.current = (update) => {
      const cb = callbacks.current;
      if (update.docChanged) {
        cb.onChange?.({
          length: update.state.doc.length,
          loaded: update.transactions.some(
            (tr) =>
              tr.annotation(loadedText) ||
              tr.isUserEvent('input.paste') ||
              tr.isUserEvent('input.drop'),
          ),
        });
        const tooBig = update.state.doc.length > init.highlightMaxChars;
        if (tooBig !== degraded.current) {
          degraded.current = tooBig;
          cb.onDegraded?.(tooBig);
          if (tooBig && !init.readOnly) cb.onHistory?.({ canUndo: false, canRedo: false });
          // Dispatching inside an update is not allowed; reconfigure right after it.
          queueMicrotask(() =>
            viewRef.current?.dispatch({
              effects: [
                languageCompartment.current.reconfigure(
                  tooBig ? [] : getLanguageExtension(callbacks.current.language),
                ),
                ...(!init.readOnly
                  ? [undoHistory.current.reconfigure(tooBig ? [] : history())]
                  : []),
              ],
            }),
          );
        }
      }
      if (update.docChanged || update.selectionSet) {
        const head = update.state.selection.main.head;
        const line = update.state.doc.lineAt(head);
        // Column counts Unicode code points (what people count), not UTF-16 units.
        cb.onCursor?.({
          line: line.number,
          column:
            head -
            line.from +
            1 -
            (line.text.slice(0, head - line.from).match(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g)
              ?.length ?? 0),
        });
      }
      if (!init.readOnly && !degraded.current && update.docChanged) {
        cb.onHistory?.({
          canUndo: undoDepth(update.state) > 0,
          canRedo: redoDepth(update.state) > 0,
        });
      }
    };

    const extensions: Extension[] = [
      cdtTheme,
      diagnostic.current.of([]),
      syntaxHighlighting(cdtHighlight, { fallback: false }),
      lineNumbers(),
      init.language === 'plain' ? [] : folding,
      textMarks,
      searchCompartment.current.of([]),
      keymap.of([
        {
          key: 'Mod-f',
          run: () => {
            loadSearch();
            return true;
          },
        },
      ]),
      drawSelection(),
      highlightActiveLine(),
      highlightActiveLineGutter(),
      languageCompartment.current.of(getLanguageExtension(init.language)),
      wrapCompartment.current.of(init.wrap ? EditorView.lineWrapping : []),
      darkCompartment.current.of(EditorView.darkTheme.of(init.dark)),
      EditorView.contentAttributes.of({
        'aria-label': init.label,
        tabindex: '0',
        spellcheck: 'false',
        autocorrect: 'off',
        autocapitalize: 'off',
      }),
      init.placeholder ? cmPlaceholder(init.placeholder) : [],
      EditorView.updateListener.of((update) => report.current(update)),
    ];
    if (init.readOnly) {
      extensions.push(EditorState.readOnly.of(true)); // stays focusable/selectable; aria-readonly set by CM
    } else {
      extensions.push(
        undoHistory.current.of(history()),
        Prec.high(
          keymap.of([
            {
              key: 'Mod-Enter',
              run: () => {
                callbacks.current.onSubmit?.();
                return true;
              },
            },
          ]),
        ),
        keymap.of([...defaultKeymap, ...historyKeymap]),
      );
    }

    const view = new EditorView({
      state: EditorState.create({ doc: init.value, extensions }),
      parent: mount,
    });
    viewRef.current = view;
    return () => {
      view.destroy();
      mount.remove();
      viewRef.current = null;
    };
  }, [init]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const pos = props.errorOffset;
    const mark =
      pos === undefined
        ? []
        : EditorView.decorations.of(
            Decoration.set([
              Decoration.line({ class: 'cm-error-line' }).range(
                view.state.doc.lineAt(Math.min(pos, view.state.doc.length)).from,
              ),
            ]),
          );
    view.dispatch({ effects: diagnostic.current.reconfigure(mark) });
  }, [props.errorOffset]);
  const { marks } = props;
  useEffect(() => {
    viewRef.current?.dispatch({ effects: setMarks.of(marks ?? []) });
  }, [marks]);
  // Controlled value (read-only output editor).
  useEffect(() => {
    const view = viewRef.current;
    if (!view || props.value === undefined) return;
    if (view.state.doc.toString() === props.value) return;
    replaceText(view, (change) => report.current(change), {
      changes: { from: 0, to: view.state.doc.length, insert: props.value },
      selection: { anchor: 0 },
      annotations: Transaction.addToHistory.of(false),
    });
  }, [props.value]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: wrapCompartment.current.reconfigure(props.wrap ? EditorView.lineWrapping : []),
    });
  }, [props.wrap]);

  useEffect(() => {
    if (degraded.current) return;
    viewRef.current?.dispatch({
      effects: languageCompartment.current.reconfigure(getLanguageExtension(props.language)),
    });
  }, [props.language]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: darkCompartment.current.reconfigure(EditorView.darkTheme.of(props.dark)),
    });
  }, [props.dark]);

  useImperativeHandle(
    ref,
    (): EditorHandle => ({
      getText: () => viewRef.current?.state.doc.toString() ?? '',
      setText(text) {
        const view = viewRef.current;
        if (!view) return;
        replaceText(view, (change) => report.current(change), {
          changes: { from: 0, to: view.state.doc.length, insert: text },
          selection: { anchor: 0 },
          scrollIntoView: true,
          // Never merged into the previous typing group.
          annotations: [isolateHistory.of('full'), loadedText.of(true)],
        });
      },
      applyEdits(edits) {
        viewRef.current?.dispatch({
          changes: edits.map((e) => ({ from: e.from, to: e.to, insert: e.insert })),
          annotations: isolateHistory.of('full'),
        });
      },
      undo() {
        const view = viewRef.current;
        if (view) undo(view);
      },
      redo() {
        const view = viewRef.current;
        if (view) redo(view);
      },
      jumpTo(offset) {
        const view = viewRef.current;
        if (!view) return;
        const anchor = Math.max(0, Math.min(offset, view.state.doc.length));
        view.dispatch({
          selection: { anchor, head: Math.min(anchor + 1, view.state.doc.length) },
          effects: EditorView.scrollIntoView(anchor, { y: 'center' }),
        });
        view.focus();
      },
      focus: () => viewRef.current?.focus(),
      openSearch: loadSearch,
    }),
    [],
  );

  return <div ref={hostRef} data-editor className="block h-full w-full" />;
}
