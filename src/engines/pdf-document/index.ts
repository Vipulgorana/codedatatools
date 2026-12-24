/**
 * Opens PDF files and puts pages together into a new one (ADR-078). The new file gets only what its
 * pages use, so a page that was left out cannot be recovered from it. pdf-lib reads and writes the
 * objects; its own `copyPages` loses bookmarks, form fields and links between pages.
 */
import {
  EncryptedPDFError,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNull,
  PDFNumber,
  PDFPageLeaf,
  PDFPageTree,
  PDFRawStream,
  PDFRef,
  PDFStream,
  PDFString,
  decodePDFRawStream,
  type PDFObject,
  type PDFPage,
} from '@cantoo/pdf-lib';
import { PDF_PROBLEMS, type PdfProblemCode } from '../pdf-shared/problems';

/** A problem that the visitor can read. */
export class PdfProblem extends Error {
  constructor(
    readonly code: PdfProblemCode | 'PDF_TASK',
    message: string,
  ) {
    super(message);
  }
}
const problem = (code: PdfProblemCode) => new PdfProblem(code, PDF_PROBLEMS[code]);

const n = (name: string) => PDFName.of(name);

/** The header may follow up to 1,024 other bytes, which is what readers accept. */
export function looksLikePdf(bytes: Uint8Array): boolean {
  return String.fromCharCode(...bytes.subarray(0, 1024)).includes('%PDF-');
}

/** Decrypts too. Some files are encrypted with an empty password and open for everyone. */
export async function openPdf(bytes: Uint8Array, password?: string): Promise<PDFDocument> {
  if (!looksLikePdf(bytes)) throw problem('PDF_NOT_A_PDF');
  const load = (secret?: string) =>
    PDFDocument.load(bytes, {
      updateMetadata: false,
      ...(secret === undefined ? {} : { password: secret }),
    });
  const isWrong = (error: unknown) => /password/i.test(String(error));
  try {
    let document: PDFDocument;
    try {
      document = await load();
    } catch (error) {
      if (!(error instanceof EncryptedPDFError)) throw error;
      try {
        document = await load('');
      } catch (second) {
        if (!isWrong(second)) throw second;
        if (!password) throw problem('PDF_PASSWORD_NEEDED');
        try {
          document = await load(password);
        } catch (third) {
          throw isWrong(third) ? problem('PDF_PASSWORD_WRONG') : third;
        }
      }
    }
    if (document.getPages().length === 0) throw problem('PDF_DAMAGED');
    return document;
  } catch (error) {
    throw error instanceof PdfProblem ? error : problem('PDF_DAMAGED');
  }
}

export interface PagePick {
  /** Index into the list of documents. */
  source: number;
  /** Counted from 0. */
  page: number;
  /** Clockwise, added to the rotation that the page has. */
  rotate?: number;
}
export interface AssembleOptions {
  /** Attached files. Leave them out when one document becomes several. */
  attachments?: boolean;
  /** One name for each document. Its bookmarks are then grouped under the name. */
  bookmarkNames?: readonly string[];
}

const INHERITED = ['Resources', 'MediaBox', 'CropBox', 'Rotate'];
/** Lists in which an entry for something that was left out has to disappear. */
const NO_GAPS = new Set(['Kids', 'Fields', 'K', 'CO', 'Annots', 'AF']);

interface Bookmark {
  title: PDFObject;
  target: [string, PDFObject] | null;
  style: [PDFName, PDFObject][];
  isOpen: boolean;
  children: Bookmark[];
}

/** Everything about one source document that depends on which of its pages stay. */
class Source {
  readonly pages: PDFPage[];
  readonly dead = new Set<PDFRef>();
  readonly livePages = new Set<PDFRef>();
  readonly isWhole: boolean;
  private readonly map = new Map<PDFRef, PDFRef>();
  private readonly named: Map<string, PDFObject>;

  constructor(
    readonly document: PDFDocument,
    private readonly target: PDFDocument,
    picks: readonly PagePick[],
  ) {
    this.pages = document.getPages();
    for (const pick of picks) {
      const page = this.pages[pick.page];
      if (!page) throw new PdfProblem('PDF_TASK', `There is no page ${pick.page + 1}.`);
      this.livePages.add(page.ref);
    }
    this.isWhole = this.livePages.size === this.pages.length;
    this.named = this.namedDestinations();
    const liveAnnotations = this.annotationsOf((ref) => this.livePages.has(ref));
    for (const { ref } of this.pages) if (!this.livePages.has(ref)) this.dead.add(ref);
    if (this.isWhole) return;
    for (const ref of this.annotationsOf((page) => this.dead.has(page)))
      if (!liveAnnotations.has(ref)) this.dead.add(ref);
    for (const field of this.formFields()) this.dropField(field, liveAnnotations);
    const tree = this.catalog.lookup(n('StructTreeRoot'));
    if (tree instanceof PDFDict) this.isStructureLive(tree, undefined, new Set());
  }

  get catalog(): PDFDict {
    return this.document.catalog;
  }
  private lookup(object: PDFObject | undefined): PDFObject | undefined {
    return this.document.context.lookup(object);
  }

  private annotationsOf(wanted: (page: PDFRef) => boolean): Set<PDFRef> {
    const found = new Set<PDFRef>();
    for (const { ref, node } of this.pages) {
      if (!wanted(ref)) continue;
      const list = node.lookup(n('Annots'));
      if (list instanceof PDFArray)
        for (const item of list.asArray()) if (item instanceof PDFRef) found.add(item);
    }
    return found;
  }

  /** Names stand for places in this document only, so every use of one becomes the place itself. */
  private namedDestinations(): Map<string, PDFObject> {
    const found = new Map<string, PDFObject>();
    const old = this.catalog.lookup(n('Dests'));
    if (old instanceof PDFDict)
      for (const [name, value] of old.entries()) found.set(name.decodeText(), value);
    const names = this.catalog.lookup(n('Names'));
    if (names instanceof PDFDict)
      for (const [name, value] of this.nameTree(names.get(n('Dests')))) found.set(name, value);
    return found;
  }
  nameTree(root: PDFObject | undefined): [string, PDFObject][] {
    const found: [string, PDFObject][] = [];
    const seen = new Set<PDFObject>();
    const visit = (object: PDFObject | undefined) => {
      const node = this.lookup(object);
      if (!(node instanceof PDFDict) || seen.has(node)) return;
      seen.add(node);
      const names = node.lookup(n('Names'));
      if (names instanceof PDFArray)
        for (let i = 0; i + 1 < names.size(); i += 2) {
          const key = names.lookup(i);
          if (key instanceof PDFString || key instanceof PDFHexString)
            found.push([key.decodeText(), names.get(i + 1)]);
        }
      const kids = node.lookup(n('Kids'));
      if (kids instanceof PDFArray) kids.asArray().forEach(visit);
    };
    visit(root);
    return found;
  }
  /** The place that a link or bookmark goes to, as `[page /Fit …]`. */
  private place(object: PDFObject | undefined): PDFArray | undefined {
    let value = this.lookup(object);
    if (value instanceof PDFName || value instanceof PDFString || value instanceof PDFHexString)
      value = this.lookup(this.named.get(value.decodeText()));
    if (value instanceof PDFDict) value = value.lookup(n('D'));
    return value instanceof PDFArray ? value : undefined;
  }

  formFields(): PDFRef[] {
    const form = this.catalog.lookup(n('AcroForm'));
    const fields = form instanceof PDFDict ? form.lookup(n('Fields')) : undefined;
    return fields instanceof PDFArray
      ? fields.asArray().filter((f): f is PDFRef => f instanceof PDFRef)
      : [];
  }
  /** A field goes when none of its boxes is on a page that stays. */
  private dropField(ref: PDFRef, live: Set<PDFRef>, seen = new Set<PDFRef>()): boolean {
    if (seen.has(ref)) return false;
    seen.add(ref);
    const field = this.lookup(ref);
    const kids = field instanceof PDFDict ? field.lookup(n('Kids')) : undefined;
    const refs =
      kids instanceof PDFArray
        ? kids.asArray().filter((k): k is PDFRef => k instanceof PDFRef)
        : [];
    const isLive = refs.length
      ? refs.map((kid) => this.dropField(kid, live, seen)).includes(true)
      : live.has(ref);
    if (!isLive) this.dead.add(ref);
    return isLive;
  }

  /** Tags hold the text for screen readers, so those of a removed page have to go with it. */
  private isStructureLive(
    object: PDFObject | undefined,
    page: PDFObject | undefined,
    seen: Set<PDFObject>,
  ): boolean {
    if (object instanceof PDFNumber) return page instanceof PDFRef && this.livePages.has(page);
    const node = this.lookup(object);
    if (node instanceof PDFArray)
      return node
        .asArray()
        .map((kid) => this.isStructureLive(kid, page, seen))
        .includes(true);
    if (!(node instanceof PDFDict) || seen.has(node)) return false;
    seen.add(node);
    const own = node.get(n('Pg')) ?? page;
    const kids = node.get(n('K'));
    const isLive =
      kids !== undefined
        ? this.isStructureLive(kids, own, seen)
        : own instanceof PDFRef && this.livePages.has(own);
    if (!isLive && object instanceof PDFRef) this.dead.add(object);
    return isLive;
  }

  /** The new place of an object. Its content follows in `finish`. */
  copyRef(ref: PDFRef): PDFObject {
    if (this.dead.has(ref)) return PDFNull;
    const known = this.map.get(ref);
    if (known) return known;
    if (this.lookup(ref) === undefined) return PDFNull;
    const fresh = this.target.context.nextRef();
    this.map.set(ref, fresh);
    this.queue.push([ref, fresh]);
    return fresh;
  }
  private readonly queue: [PDFRef, PDFRef][] = [];
  setPage(ref: PDFRef, fresh: PDFRef): void {
    this.map.set(ref, fresh);
  }
  finish(): void {
    for (let next = this.queue.pop(); next; next = this.queue.pop()) {
      const object = this.lookup(next[0]);
      if (object) this.target.context.assign(next[1], this.copy(object));
    }
  }

  copy(object: PDFObject): PDFObject {
    if (object instanceof PDFRef) return this.copyRef(object);
    if (object instanceof PDFArray) return this.copyArray(object, false);
    if (object instanceof PDFStream) {
      const bytes = object instanceof PDFRawStream ? object.asUint8Array() : object.getContents();
      return PDFRawStream.of(this.copyDict(object.dict), bytes);
    }
    if (object instanceof PDFDict) return this.copyDict(object);
    return object;
  }
  private copyArray(array: PDFArray, noGaps: boolean): PDFArray {
    const fresh = PDFArray.withContext(this.target.context);
    for (const item of array.asArray()) {
      const copy = this.copy(item);
      if (!noGaps || copy !== PDFNull) fresh.push(copy);
    }
    return fresh;
  }
  copyDict(dict: PDFDict, skip: readonly string[] = []): PDFDict {
    const fresh = new Map<PDFName, PDFObject>();
    const isGoTo = dict.get(n('S')) === n('GoTo');
    for (const [key, value] of dict.entries()) {
      const name = key.decodeText();
      if (skip.includes(name)) continue;
      if (name === 'Dest' || (isGoTo && name === 'D')) {
        const place = this.place(value);
        if (place) fresh.set(key, this.copyArray(place, false));
        continue;
      }
      const list = NO_GAPS.has(name) ? this.lookup(value) : undefined;
      fresh.set(key, list instanceof PDFArray ? this.copyArray(list, true) : this.copy(value));
    }
    return PDFDict.fromMapWithContext(fresh, this.target.context);
  }

  bookmarks(): Bookmark[] {
    const seen = new Set<PDFObject>();
    const list = (parent: PDFDict): Bookmark[] => {
      const found: Bookmark[] = [];
      let item = parent.lookup(n('First'));
      while (item instanceof PDFDict && !seen.has(item)) {
        seen.add(item);
        const children = list(item);
        const action = item.lookup(n('A'));
        const isJump = action instanceof PDFDict && action.get(n('S')) === n('GoTo');
        const place = this.place(
          item.get(n('Dest')) ?? (isJump ? (action as PDFDict).get(n('D')) : undefined),
        );
        const page = place?.get(0);
        const isLive = page instanceof PDFRef && this.livePages.has(page);
        const title = item.get(n('Title'));
        if (title && (this.isWhole || isLive || children.length)) {
          const count = item.lookup(n('Count'));
          found.push({
            title: this.lookup(title) ?? title,
            target: place
              ? isLive
                ? ['Dest', this.copyArray(place, false)]
                : null
              : action instanceof PDFDict
                ? ['A', this.copyDict(action)]
                : null,
            style: ['C', 'F'].flatMap((key) => {
              const value = item instanceof PDFDict ? item.get(n(key)) : undefined;
              return value ? [[n(key), this.copy(value)] as [PDFName, PDFObject]] : [];
            }),
            isOpen: count instanceof PDFNumber && count.asNumber() > 0,
            children,
          });
        }
        item = item.lookup(n('Next'));
      }
      return found;
    };
    const root = this.catalog.lookup(n('Outlines'));
    return root instanceof PDFDict ? list(root) : [];
  }
}

function writeBookmarks(target: PDFDocument, bookmarks: readonly Bookmark[]): void {
  const { context } = target;
  const write = (parent: PDFRef, dict: PDFDict, items: readonly Bookmark[]): number => {
    const refs = items.map(() => context.nextRef());
    let shown = 0;
    items.forEach((item, i) => {
      const [ref, before, after] = [refs[i] as PDFRef, refs[i - 1], refs[i + 1]];
      const entry = context.obj({ Title: item.title, Parent: parent });
      if (item.target) entry.set(n(item.target[0]), item.target[1]);
      for (const [key, value] of item.style) entry.set(key, value);
      if (before) entry.set(n('Prev'), before);
      if (after) entry.set(n('Next'), after);
      const inside = write(ref, entry, item.children);
      if (inside) entry.set(n('Count'), PDFNumber.of(item.isOpen ? inside : -inside));
      shown += 1 + (item.isOpen ? inside : 0);
      context.assign(ref, entry);
    });
    const [first, last] = [refs[0], refs.at(-1)];
    if (first && last) {
      dict.set(n('First'), first);
      dict.set(n('Last'), last);
    }
    return shown;
  };
  if (bookmarks.length === 0) return;
  const root = context.nextRef();
  const dict = context.obj({ Type: 'Outlines' });
  dict.set(n('Count'), PDFNumber.of(write(root, dict, bookmarks)));
  context.assign(root, dict);
  target.catalog.set(n('Outlines'), root);
}

const list = (dict: PDFDict | undefined, key: string): PDFObject[] => {
  const value = dict?.lookup(n(key));
  return value instanceof PDFArray ? value.asArray() : [];
};

/** Fields with the same name share one value in PDF, so a second file's fields get new names. */
function writeForm(target: PDFDocument, sources: readonly Source[]): void {
  const { context } = target;
  const names = new Set<string>();
  const fields: PDFObject[] = [];
  const resources = context.obj({});
  let form: PDFDict | undefined;
  for (const source of sources) {
    const old = source.catalog.lookup(n('AcroForm'));
    if (!(old instanceof PDFDict)) continue;
    const copy = source.copyDict(old, [
      'Fields',
      ...(sources.length > 1 ? ['XFA', 'CO', 'SigFlags'] : source.isWhole ? [] : ['XFA']),
    ]);
    source.finish();
    const roots = source
      .formFields()
      .map((ref) => source.copyRef(ref))
      .filter((ref) => ref !== PDFNull);
    source.finish();
    if (roots.length === 0 && !source.isWhole) continue;
    const taken = new Set(names);
    for (const ref of roots) {
      const field = context.lookup(ref);
      const title = field instanceof PDFDict ? field.lookup(n('T')) : undefined;
      if (!(title instanceof PDFString || title instanceof PDFHexString)) continue;
      const name = title.decodeText();
      let fresh = name;
      for (let i = 2; taken.has(fresh); i++) fresh = `${name}_${i}`;
      if (fresh !== name) (field as PDFDict).set(n('T'), PDFHexString.fromText(fresh));
      names.add(fresh);
    }
    fields.push(...roots);
    const kinds = copy.lookup(n('DR'));
    if (kinds instanceof PDFDict)
      for (const [kind, value] of kinds.entries()) {
        const [mine, theirs] = [resources.lookup(kind), context.lookup(value)];
        if (mine instanceof PDFDict && theirs instanceof PDFDict) {
          for (const [key, item] of theirs.entries()) if (!mine.has(key)) mine.set(key, item);
        } else if (!mine) resources.set(kind, theirs ?? value);
      }
    if (!form) form = copy;
    else if (copy.has(n('NeedAppearances')))
      form.set(n('NeedAppearances'), copy.get(n('NeedAppearances')) as PDFObject);
  }
  if (!form) return;
  form.set(n('Fields'), context.obj(fields));
  if (resources.keys().length) form.set(n('DR'), resources);
  target.catalog.set(n('AcroForm'), context.register(form));
}

/** Layers of several documents, each with its own list of what is hidden. */
function writeLayers(target: PDFDocument, sources: readonly Source[]): void {
  const { context } = target;
  const parts = sources.flatMap((source) => {
    const layers = source.catalog.lookup(n('OCProperties'));
    if (!(layers instanceof PDFDict)) return [];
    const copy = source.copyDict(layers);
    source.finish();
    return [copy];
  });
  const [first] = parts;
  if (!first) return;
  if (parts.length > 1) {
    const defaults = parts.map((part) => {
      const d = part.lookup(n('D'));
      return d instanceof PDFDict ? d : undefined;
    });
    const all = (key: string) => defaults.flatMap((d) => list(d, key));
    first.set(n('OCGs'), context.obj(parts.flatMap((part) => list(part, 'OCGs'))));
    const merged = context.obj({ Order: all('Order'), OFF: all('OFF'), Locked: all('Locked') });
    first.set(n('D'), merged);
    first.delete(n('Configs'));
  }
  target.catalog.set(n('OCProperties'), context.register(first));
}

function writeAttachments(target: PDFDocument, sources: readonly Source[]): void {
  const { context } = target;
  const files = new Map<string, PDFObject>();
  for (const source of sources) {
    const names = source.catalog.lookup(n('Names'));
    if (!(names instanceof PDFDict)) continue;
    for (const [name, file] of source.nameTree(names.get(n('EmbeddedFiles')))) {
      let fresh = name;
      for (let i = 2; files.has(fresh); i++) fresh = `${name} (${i})`;
      files.set(fresh, source.copy(file));
    }
    source.finish();
  }
  if (files.size === 0) return;
  const sorted = [...files].sort(([a], [b]) => (a < b ? -1 : 1));
  const names = sorted.flatMap(([name, file]) => [PDFHexString.fromText(name), file]);
  target.catalog.set(n('Names'), context.obj({ EmbeddedFiles: { Names: names } }));
}

/** What describes one whole document, and would be wrong for a selection or for several. */
const ONLY_WHOLE = ['OpenAction', 'PageLabels', 'AF', 'Threads', 'Extensions', 'DSS', 'Perms'];
const HANDLED = ['Type', 'Pages', 'Outlines', 'Names', 'Dests', 'AcroForm', 'OCProperties'];

/** A new document from pages of others, in the order of `picks`. The sources stay unchanged. */
export async function assemble(
  documents: readonly PDFDocument[],
  picks: readonly PagePick[],
  { attachments = true, bookmarkNames }: AssembleOptions = {},
): Promise<PDFDocument> {
  if (picks.length === 0) throw new PdfProblem('PDF_TASK', 'No page is left.');
  const target = await PDFDocument.create({ updateMetadata: false });
  const { context } = target;
  const sources = documents.map(
    (document, i) =>
      new Source(
        document,
        target,
        picks.filter((p) => p.source === i),
      ),
  );
  const used = sources.filter((s) => s.livePages.size > 0);

  const treeRef = context.nextRef();
  const tree = PDFPageTree.withContext(context);
  context.assign(treeRef, tree);
  target.catalog.set(n('Pages'), treeRef);
  const refs = picks.map(() => context.nextRef());
  const isFirst = picks.map((pick, i) => {
    const same = (p: PagePick) => p.source === pick.source && p.page === pick.page;
    return picks.findIndex(same) === i;
  });
  // All pages get their place before any content is copied, because links lead to other pages.
  picks.forEach((pick, i) => {
    const source = sources[pick.source];
    const page = source?.pages[pick.page];
    if (source && page && isFirst[i]) source.setPage(page.ref, refs[i] as PDFRef);
  });
  picks.forEach((pick, i) => {
    const source = sources[pick.source] as Source;
    const { node } = source.pages[pick.page] as PDFPage;
    // A field or note can belong to one page only.
    const dict = source.copyDict(node, ['Parent', 'B', 'Thumb', ...(isFirst[i] ? [] : ['Annots'])]);
    for (const name of INHERITED) {
      const value = node.getInheritableAttribute(n(name));
      if (value && !dict.has(n(name))) dict.set(n(name), source.copy(value));
    }
    // Without a size every reader takes US Letter.
    if (!(dict.lookup(n('MediaBox')) instanceof PDFArray))
      dict.set(n('MediaBox'), context.obj([0, 0, 612, 792]));
    if (pick.rotate) {
      const old = dict.lookup(n('Rotate'));
      const turned = (old instanceof PDFNumber ? old.asNumber() : 0) + pick.rotate;
      dict.set(n('Rotate'), PDFNumber.of(((turned % 360) + 360) % 360));
    }
    dict.set(n('Type'), n('Page'));
    dict.set(n('Parent'), treeRef);
    context.assign(refs[i] as PDFRef, PDFPageLeaf.fromMapWithContext(dict.asMap(), context));
  });
  tree.set(n('Kids'), context.obj(refs));
  tree.set(n('Count'), PDFNumber.of(refs.length));

  const [only] = used;
  if (only && used.length === 1) {
    const isSame = only.isWhole && picks.every((p, i) => p.page === i);
    const skip = [...HANDLED, ...(isSame ? [] : ONLY_WHOLE), ...(attachments ? [] : ['AF'])];
    for (const [key, value] of only.copyDict(only.catalog, skip).entries())
      target.catalog.set(key, value);
    const info = only.document.context.trailerInfo.Info;
    if (info) context.trailerInfo.Info = only.copy(info);
  }
  for (const source of used) source.finish();
  writeForm(target, used);
  writeLayers(target, used);
  if (attachments) writeAttachments(target, used);
  writeBookmarks(
    target,
    used.flatMap((source) => {
      const name = bookmarkNames?.[sources.indexOf(source)];
      const own = source.bookmarks();
      if (name === undefined) return own;
      const first = picks.findIndex((p) => sources[p.source] === source);
      const place = context.obj([refs[first] as PDFRef, n('Fit')]);
      const title = PDFHexString.fromText(name);
      return [{ title, target: ['Dest', place], style: [], isOpen: false, children: own }];
    }),
  );
  for (const source of used) source.finish();
  return target;
}

/** The same document with only the objects that it uses, decrypted. */
export const rebuild = (document: PDFDocument): Promise<PDFDocument> =>
  assemble(
    [document],
    document.getPageIndices().map((page) => ({ source: 0, page })),
  );

export function savePdf(document: PDFDocument): Promise<Uint8Array<ArrayBuffer>> {
  // PDF/A-1, a format for archives, allows no compressed object lists.
  const metadata = document.catalog.lookup(n('Metadata'));
  const text =
    metadata instanceof PDFRawStream
      ? new TextDecoder().decode(decodePDFRawStream(metadata).decode())
      : '';
  return document.save({
    useObjectStreams: !/pdfaid:part(?:>|=["'])\s*1/.test(text),
    addDefaultPage: false,
    updateFieldAppearances: false,
  });
}

/** A signature covers the exact bytes of a file, so every change breaks it. */
export function isSigned(document: PDFDocument): boolean {
  const { context } = document;
  return context.enumerateIndirectObjects().some(([, object]) => {
    if (!(object instanceof PDFDict)) return false;
    return object.get(n('FT')) === n('Sig') && context.lookup(object.get(n('V'))) !== undefined;
  });
}
