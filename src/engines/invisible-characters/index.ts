import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { utf8ByteLength } from '../../workspace/utf8';
import { codePointLabel, hiddenKind } from '../invisible-shared/characters';
import { textLocation } from '../json-shared/location';

export interface InvisibleOptions {
  /** `clean` takes the characters out, `marked` writes their codes in the text. */
  show?: 'clean' | 'marked';
  /** Turns curly quotes, long dashes and … into the characters on a keyboard. */
  plainPunctuation?: boolean;
}
export const INVISIBLE_CODES = [
  'HIDDEN_CHARACTER',
  'HIDDEN_NONE',
  'HIDDEN_KEPT',
  'INPUT_TOO_LARGE',
] as const;
export const INVISIBLE_HARD_BYTES = 10 * 1024 * 1024;

const EMOJI = /\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|[\u20e3#*\d]/u;
/** Scripts whose spelling uses the joiners, such as Persian, Hindi and Sinhala. */
const JOINING =
  /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Oriya}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}\p{Script=Khmer}\p{Script=Mongolian}\p{M}]/u;

/** Whether the character belongs to the emoji or word around it. */
function needed(code: number, before: string, after: string): boolean {
  if (code === 0xfe0f || code === 0xfe0e) return EMOJI.test(before);
  if (code === 0x200d && (EMOJI.test(after) || /[\u2640\u2642\u2695\u2696\u2708]/.test(after)))
    return EMOJI.test(before) || before === '\ufe0f';
  if (code === 0x200c || code === 0x200d) return JOINING.test(before) && JOINING.test(after || ' ');
  // Flags of England, Scotland and Wales are a black flag followed by tags.
  if (code >= 0xe0020 && code <= 0xe007f)
    return before === '🏴' || /[\u{e0020}-\u{e007e}]/u.test(before);
  return false;
}

const PLAIN: Record<string, string> = {
  '‘': "'",
  '’': "'",
  '‚': "'",
  '“': '"',
  '”': '"',
  '„': '"',
  '–': '-',
  '—': '-',
  '−': '-',
  '‑': '-',
  '‐': '-',
  '…': '...',
};

export const engine: Engine<InvisibleOptions | undefined> = (input, options): EngineResult => {
  if (utf8ByteLength(input) > INVISIBLE_HARD_BYTES)
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `The text is larger than ${formatBytes(INVISIBLE_HARD_BYTES)}.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  const found = new Map<number, { name: string; count: number; offset: number }>();
  let kept = 0;
  let firstKept = 0;
  let output = '';
  let before = '';
  /** Inside a flag, whether its tags are part of it. */
  let inTags = false;
  for (let i = 0; i < input.length;) {
    const code = input.codePointAt(i) ?? 0;
    const c = String.fromCodePoint(code);
    const next = i + c.length;
    const kind = code < 0x7f && code >= 32 ? null : hiddenKind(code);
    if (!kind) {
      output += options?.plainPunctuation ? (PLAIN[c] ?? c) : c;
    } else {
      const after = next < input.length ? String.fromCodePoint(input.codePointAt(next) ?? 0) : '';
      const tag = code >= 0xe0020 && code <= 0xe007f;
      const fine: boolean = needed(code, before, after) && (!tag || before === '🏴' || inTags);
      if (tag) inTags = fine;
      if (fine) {
        if (kept++ === 0) firstKept = i;
        output += c;
      } else {
        const entry = found.get(code);
        if (entry) entry.count++;
        else found.set(code, { name: kind.name, count: 1, offset: i });
        output += options?.show === 'marked' ? `[${codePointLabel(code)}]` : kind.replacement;
      }
    }
    before = c;
    i = next;
  }
  const list = [...found].sort((a, b) => b[1].count - a[1].count);
  const diagnostics: Diagnostic[] = list.slice(0, 30).map(([code, { name, count, offset }]) => ({
    severity: 'warning',
    code: 'HIDDEN_CHARACTER',
    message: `${name}, ${codePointLabel(code)}: ${count === 1 ? 'once' : `${count.toLocaleString('en')} times, first here`}.`,
    ...textLocation(input, offset),
  }));
  if (list.length === 0)
    diagnostics.push({
      severity: 'info',
      code: 'HIDDEN_NONE',
      message: 'There are no hidden characters in this text.',
      line: 1,
      column: 1,
      offset: 0,
    });
  if (kept > 0)
    diagnostics.push({
      severity: 'info',
      code: 'HIDDEN_KEPT',
      message: `${kept === 1 ? '1 joiner stays' : `${kept.toLocaleString('en')} joiners stay`}, because an emoji or a word needs ${kept === 1 ? 'it' : 'them'}.`,
      ...textLocation(input, firstKept),
    });
  return { ok: true, output, diagnostics };
};
