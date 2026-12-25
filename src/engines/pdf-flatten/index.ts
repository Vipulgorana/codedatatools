/** Says what becomes part of the page. `apply.ts` does it. */
import type { Engine } from '../../workspace/contracts';
import { answer, pdfProblem, plural, readSettings } from '../pdf-shared';

export const FLATTEN_CODES = ['PDF_NOTHING_CHOSEN'] as const;

export interface FlattenOptions {
  fields: boolean;
  comments: boolean;
}

/** `fields=12`, `comments=3` and `keep=comments`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const kept = (o['keep'] ?? '').split(/\s+/);
  if (kept.includes('fields') && kept.includes('comments'))
    return pdfProblem('PDF_NOTHING_CHOSEN', 'Choose form fields, comments or both.');
  const line = (what: string, one: string) => {
    const count = Number(o[what] ?? 0);
    return `${plural(count, one)}: ${kept.includes(what) ? 'can still be changed' : 'part of the page'}`;
  };
  return answer(line('fields', 'form field'), line('comments', 'comment'), 'Links: still work');
};
