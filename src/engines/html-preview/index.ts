import { formatBytes } from '../../workspace/format';
import type { Diagnostic, Engine } from '../../workspace/contracts';
import { utf8ByteLength } from '../../workspace/utf8';

export const HTML_PREVIEW_HARD_BYTES = 10_000_000;

/**
 * Policy of the previewed document (ADR-050). Nothing loads and no script runs; only inline styles
 * and `data:` images and fonts are allowed. The sandboxed frame is the second, separate barrier.
 */
export const PREVIEW_POLICY =
  "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:";

/**
 * Must be the first thing the parser sees: a policy only covers content that follows it. The user
 * can add more policies after it, but those can only restrict the document further.
 */
export const PREVIEW_PREFIX = `<meta http-equiv="Content-Security-Policy" content="${PREVIEW_POLICY}">`;

const error = (code: (typeof HTML_PREVIEW_ERROR_CODES)[number], message: string): Diagnostic => ({
  severity: 'error',
  code,
  message,
  line: 1,
  column: 1,
  offset: 0,
});

/**
 * The policy stops every request, but browsers may still open a connection to the other host for
 * `<link>` hints, frames and followed links, and that alone shows a tracker the visitor's address.
 * None of these can work in the preview, so their start tags are disarmed in the text. A start tag
 * always appears literally in the source (character references cannot form one), so matching text
 * cannot miss any, including in templates. The parser keeps the first of duplicate attributes,
 * which is why the added ones win. They hold no quotes, so they cannot end an attribute value.
 */
const DISARM: readonly (readonly [RegExp, string])[] = [
  // `meta` is also an empty head element, so the page structure stays the same.
  [/<link(?=[\s/>])/gi, '<meta'],
  // A nested document would escape these replacements, so frames are emptied.
  [/<(iframe|frame)(?=[\s/>])/gi, '<$1 srcdoc=&#32; src=about:blank '],
  // WebKit connects to the address of a clicked link even when the sandbox then refuses the pop-up,
  // so the address goes too. `#` would not do: it resolves against a `<base>` in the page.
  [/<(a|area)(?=[\s/>])/gi, '<$1 href=about:blank target=_blank '],
];

/** Every code this engine can return; the documentation audit checks that each is explained. */
export const HTML_PREVIEW_ERROR_CODES = ['HTML_EMPTY_INPUT', 'INPUT_TOO_LARGE'] as const;

/** Turns user HTML into the document for the preview frame (ADR-050). */
export const engine: Engine<unknown> = (input) => {
  if (input.trim() === '')
    return { ok: false, diagnostics: [error('HTML_EMPTY_INPUT', 'There is no HTML to preview.')] };
  if (utf8ByteLength(input) > HTML_PREVIEW_HARD_BYTES)
    return {
      ok: false,
      diagnostics: [
        error(
          'INPUT_TOO_LARGE',
          `The input is larger than the ${formatBytes(HTML_PREVIEW_HARD_BYTES)} limit.`,
        ),
      ],
    };
  const body = DISARM.reduce((html, [tag, replacement]) => html.replace(tag, replacement), input);
  return { ok: true, output: PREVIEW_PREFIX + body, diagnostics: [] };
};
