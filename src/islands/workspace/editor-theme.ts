/**
 * Editor theme: every colour is a CSS variable from src/styles/global.css, so light/dark/system
 * switching needs NO editor reconfiguration (custom properties inherit into the shadow root and
 * `light-dark()` resolves per element). Only CodeMirror's base-theme "dark" flag is synced
 * (see CodeEditor), which affects its few built-in defaults.
 */
import { HighlightStyle } from '@codemirror/language';
import { EditorView } from '@codemirror/view';
import { tags as t } from '@lezer/highlight';

export const cdtTheme = EditorView.theme({
  '&': {
    height: '100%',
    color: 'var(--cdt-on-editor)',
    backgroundColor: 'var(--cdt-editor)',
    fontSize: 'var(--cdt-editor-text)',
  },
  '.cm-scroller': {
    fontFamily: 'var(--font-mono)',
    lineHeight: 'var(--cdt-editor-line)',
    overflow: 'auto',
  },
  '.cm-content': { caretColor: 'var(--cdt-on-editor)', padding: '8px 0' },
  '.cm-line': { padding: '0 12px' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--cdt-on-editor)' },
  '&.cm-focused': { outline: '2px solid var(--cdt-focus-ring)', outlineOffset: '-2px' },
  '.cm-gutters': {
    backgroundColor: 'var(--cdt-surface-secondary)',
    color: 'var(--cdt-on-surface-muted)',
    border: 'none',
    borderRight: '1px solid var(--cdt-border)',
  },
  '.cm-lineNumbers .cm-gutterElement': { padding: '0 8px 0 12px', minWidth: '32px' },
  '.cm-line.cm-error-line': { backgroundColor: 'var(--cdt-error-container)' },
  // Contrast themes drop the background above; an outline keeps the error line visible.
  '@media (forced-colors: active)': {
    '.cm-line.cm-error-line': { outline: '2px solid Highlight', outlineOffset: '-2px' },
  },
  '.cm-activeLine': { backgroundColor: 'transparent' },
  '.cm-activeLineGutter': {
    backgroundColor: 'var(--cdt-surface-muted)',
    color: 'var(--cdt-on-surface)',
  },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection':
    { backgroundColor: 'var(--cdt-primary-container)' },
  '.cm-placeholder': { color: 'var(--cdt-on-surface-muted)' },
});

export const cdtHighlight = HighlightStyle.define([
  { tag: [t.propertyName, t.tagName, t.keyword], color: 'var(--cdt-hl-property)' },
  { tag: t.string, color: 'var(--cdt-hl-string)' },
  { tag: [t.number, t.attributeName], color: 'var(--cdt-hl-number)' },
  {
    tag: [t.bool, t.null, t.atom, t.processingInstruction],
    color: 'var(--cdt-hl-atom)',
  },
  {
    tag: [t.separator, t.squareBracket, t.brace, t.punctuation, t.comment],
    color: 'var(--cdt-hl-punct)',
  },
  { tag: t.invalid, color: 'var(--cdt-error-fg)', textDecoration: 'underline wavy' },
]);
