import {
  decodePDFRawStream,
  PDFDict,
  type PDFDocument,
  PDFHexString,
  PDFName,
  type PDFObject,
  PDFRawStream,
  PDFStream,
  PDFString,
} from '@cantoo/pdf-lib';
import {
  type AutomaticDetail,
  type EditableDetail,
  type MetadataOptions,
  type PdfDetails,
  readPdfDate,
} from './index';

const n = (name: string) => PDFName.of(name);
const KEYS: Record<EditableDetail | AutomaticDetail, string> = {
  title: 'Title',
  author: 'Author',
  subject: 'Subject',
  keywords: 'Keywords',
  creator: 'Creator',
  producer: 'Producer',
  created: 'CreationDate',
  changed: 'ModDate',
};
const textOf = (value: PDFObject | undefined): string =>
  value instanceof PDFString || value instanceof PDFHexString
    ? value.decodeText()
    : value instanceof PDFName
      ? value.decodeText()
      : '';

const infoOf = (document: PDFDocument): PDFDict | null => {
  const info = document.context.lookup(document.context.trailerInfo.Info);
  return info instanceof PDFDict ? info : null;
};

export function readDetails(document: PDFDocument): PdfDetails {
  const info = infoOf(document);
  const fields: PdfDetails['fields'] = {};
  const others: Record<string, string> = {};
  const names = new Map(Object.entries(KEYS).map(([id, key]) => [key, id]));
  for (const [key, value] of info?.entries() ?? []) {
    const name = key.decodeText();
    const text = textOf(document.context.lookup(value)).trim();
    if (!text) continue;
    const id = names.get(name) as EditableDetail | AutomaticDetail | undefined;
    if (!id) others[name] = text;
    else fields[id] = name.endsWith('Date') ? (readPdfDate(text) ?? text) : text;
  }
  const metadata = document.catalog.lookup(n('Metadata'));
  const xmp =
    metadata instanceof PDFRawStream
      ? new TextDecoder().decode(decodePDFRawStream(metadata).decode()).trim()
      : '';
  return { fields, others, xmp };
}

/** Changes a rebuilt document, in which everything left out is gone and not only hidden. */
export function writeDetails(document: PDFDocument, options: MetadataOptions): void {
  const { context } = document;
  // The XMP copy would contradict the new values, and readers prefer it. Images and pages have some too.
  for (const [, object] of context.enumerateIndirectObjects()) {
    const dict = object instanceof PDFStream ? object.dict : object;
    if (!(dict instanceof PDFDict)) continue;
    dict.delete(n('Metadata'));
    if (options.removeRest) for (const key of ['PieceInfo', 'LastModified']) dict.delete(n(key));
  }
  const info = options.removeRest ? PDFDict.withContext(context) : infoOf(document);
  const next = info ?? PDFDict.withContext(context);
  for (const [id, text] of Object.entries(options.values) as [EditableDetail, string][]) {
    const key = n(KEYS[id]);
    if (text.trim()) next.set(key, PDFHexString.fromText(text.trim()));
    else next.delete(key);
  }
  if (next.keys().length > 0) context.trailerInfo.Info = context.register(next);
  else delete context.trailerInfo.Info;
}
