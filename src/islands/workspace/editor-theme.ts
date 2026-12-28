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
  // A long placeholder wraps instead of being cut off at the edge of a narrow pane.
  '.cm-content:has(.cm-placeholder)': {
    flexShrink: 1,
    minWidth: 0,
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
  },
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
    '.cm-searchMatch, .cm-mark-a, .cm-mark-b': { textDecoration: 'underline' },
    '.cm-mark-b': { textDecorationStyle: 'double' },
  },
  '.cm-activeLine': { backgroundColor: 'transparent' },
  '.cm-activeLineGutter': {
    backgroundColor: 'var(--cdt-surface-muted)',
    color: 'var(--cdt-on-surface)',
  },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection':
    { backgroundColor: 'var(--cdt-primary-container)' },
  '.cm-foldGutter .cm-gutterElement': {
    width: '16px',
    fontSize: '1.25em',
    textAlign: 'center',
    cursor: 'pointer',
  },
  '@media (pointer: coarse)': {
    '.cm-foldGutter .cm-gutterElement': { width: '24px' },
  },
  '.cm-foldPlaceholder': {
    margin: '0 4px',
    padding: '0 6px',
    border: '1px solid var(--cdt-border-strong)',
    borderRadius: '4px',
    backgroundColor: 'var(--cdt-surface-muted)',
    color: 'var(--cdt-on-surface)',
  },
  '.cm-panels': { backgroundColor: 'var(--cdt-surface-secondary)', color: 'var(--cdt-on-surface)' },
  '.cm-panels.cm-panels-top': { borderBottom: '1px solid var(--cdt-border)' },
  '.cm-find': {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '4px 16px',
    padding: '6px 8px',
    fontFamily: 'var(--font-sans)',
    fontSize: '13px',
  },
  '.cm-find > div': { display: 'flex', minWidth: '0', alignItems: 'center', gap: '4px' },
  '.cm-find input': {
    flex: '0 1 180px',
    width: '180px',
    minWidth: '80px',
    height: '32px',
    boxSizing: 'border-box',
    padding: '0 8px',
    border: '1px solid var(--cdt-border-input)',
    borderRadius: '6px',
    backgroundColor: 'var(--cdt-surface)',
    color: 'var(--cdt-on-surface)',
    font: 'inherit',
  },
  '.cm-find input::placeholder': { color: 'var(--cdt-on-surface-muted)' },
  '.cm-find [role=status]': {
    minWidth: '64px',
    color: 'var(--cdt-on-surface-secondary)',
    fontVariantNumeric: 'tabular-nums',
  },
  '.cm-find button': {
    minWidth: '32px',
    height: '32px',
    padding: '0 8px',
    border: '1px solid transparent',
    borderRadius: '6px',
    backgroundColor: 'transparent',
    color: 'inherit',
    font: 'inherit',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
  },
  '.cm-find button:hover': { backgroundColor: 'var(--cdt-surface-muted)' },
  '.cm-find button[aria-pressed=true]': {
    borderColor: 'var(--cdt-primary)',
    backgroundColor: 'var(--cdt-primary-container)',
    color: 'var(--cdt-on-primary-container)',
  },
  '.cm-find :is(input, button):focus-visible': {
    outline: '2px solid var(--cdt-focus-ring)',
    outlineOffset: '-1px',
  },
  '.cm-searchMatch': { backgroundColor: 'var(--cdt-warning-container)' },
  '.cm-searchMatch-selected': {
    backgroundColor: 'var(--cdt-warning-container)',
    outline: '2px solid var(--cdt-primary)',
  },
  '.cm-mark-a': {
    backgroundColor: 'var(--cdt-success-container)',
    boxShadow: 'inset 0 -2px var(--cdt-success-fg)',
  },
  '.cm-mark-b': {
    backgroundColor: 'var(--cdt-primary-container)',
    boxShadow: 'inset 0 -2px var(--cdt-primary)',
  },
  '.cm-mark-empty': { borderLeft: '2px solid var(--cdt-success-fg)' },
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
