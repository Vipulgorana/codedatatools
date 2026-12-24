/** The details that a PDF carries about itself. `apply.ts` reads and writes them. */
import type { Engine } from '../../workspace/contracts';
import { answer, pdfProblem, readSettings } from '../pdf-shared';

export const METADATA_CODES = ['PDF_BAD_DATE'] as const;

/** Those that a person writes, in the order in which readers show them. */
export const EDITABLE = {
  title: 'Title',
  author: 'Author',
  subject: 'Subject',
  keywords: 'Keywords',
} as const;
export type EditableDetail = keyof typeof EDITABLE;
/** Those that programs write. */
export const AUTOMATIC = {
  creator: 'Made with',
  producer: 'PDF made by',
  created: 'Created',
  changed: 'Changed',
} as const;
export type AutomaticDetail = keyof typeof AUTOMATIC;

export interface PdfDetails {
  fields: Partial<Record<EditableDetail | AutomaticDetail, string>>;
  /** Other entries that a program added, for example "Company". */
  others: Record<string, string>;
  /** The second place for details, XMP, as text. Empty when there is none. */
  xmp: string;
}
export interface MetadataOptions {
  values: Partial<Record<EditableDetail, string>>;
  /** Also remove programs, dates and other entries. */
  removeRest: boolean;
}

/** `D:20260314093000+01'00'` as "2026-03-14 09:30:00 +01:00". Null when it is no date. */
export function readPdfDate(text: string): string | null {
  const match =
    /^(?:D:)?(\d{4})(\d\d)?(\d\d)?(\d\d)?(\d\d)?(\d\d)?(?:(Z)|([+-])(\d\d)'?(\d\d)?)?/.exec(text);
  if (!match) return null;
  const [, year, month, day, hour, minute, second, utc, sign, hours, minutes] = match;
  const date = [year, month ?? '01', day ?? '01'].join('-');
  if (!hour) return date;
  const zone = utc ? ' UTC' : sign ? ` ${sign}${hours}:${minutes ?? '00'}` : '';
  return `${date} ${hour}:${minute ?? '00'}:${second ?? '00'}${zone}`;
}

/** Entries as a PDF stores them: `CreationDate=D:2026…`, `Author=…`. */
export const engine: Engine<unknown> = (input) => {
  const names: Record<string, string> = {
    Title: EDITABLE.title,
    Author: EDITABLE.author,
    Subject: EDITABLE.subject,
    Keywords: EDITABLE.keywords,
    Creator: AUTOMATIC.creator,
    Producer: AUTOMATIC.producer,
    CreationDate: AUTOMATIC.created,
    ModDate: AUTOMATIC.changed,
  };
  const lines: string[] = [];
  for (const [key, value] of Object.entries(readSettings(input))) {
    const date = /Date$/.test(key) ? readPdfDate(value) : value;
    if (date === null) return pdfProblem('PDF_BAD_DATE', `“${value}” is not a date.`);
    lines.push(`${names[key] ?? key}: ${date}`);
  }
  return answer(...lines);
};
