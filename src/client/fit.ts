/**
 * The box on the homepage that takes a file or a pasted text and offers the tools that fit
 * (ADR-103). Everything stays in the memory of this page; opening a tool hands it over in place.
 */
import { detectFile, detectText, detectTextFile, type Kind } from '../lib/detect';
import type { FittingTool } from '../registry/fitting';
import type { Handover } from '../workspace/handover';
import { buttonClass } from '../components/ui/variants';
import { el } from './dom';

/** A longer text would make the editor slow before its own limit can say so. */
const MAX_TEXT_BYTES = 10_000_000;

const LABELS: Readonly<Record<Kind, string>> = {
  json: 'JSON',
  'broken-json': 'JSON with a mistake in it',
  'json-lines': 'JSON Lines',
  xml: 'XML',
  yaml: 'YAML',
  toml: 'TOML',
  csv: 'a table (CSV)',
  sql: 'SQL',
  html: 'HTML',
  css: 'CSS',
  svg: 'an SVG image',
  markdown: 'Markdown',
  jwt: 'a JWT',
  base64: 'Base64',
  'base64-image': 'an image in Base64',
  'base64-pdf': 'a PDF in Base64',
  url: 'a web address',
  timestamp: 'a Unix timestamp',
  uuid: 'a UUID or ULID',
  cron: 'a cron expression',
  curl: 'a curl command',
  color: 'a color',
  text: 'plain text',
  image: 'an image',
  gif: 'a GIF',
  heic: 'a HEIC photo',
  pdf: 'a PDF',
  xlsx: 'an Excel file',
  video: 'a video',
  audio: 'an audio file',
};
const SEVERAL: Partial<Record<Kind, string>> = {
  image: 'images',
  heic: 'HEIC photos',
  pdf: 'PDFs',
};

interface Found {
  title: string;
  kind: Kind;
  given: Handover;
}
type Reading = Found | { problem: string };

const shorten = (name: string) =>
  name.length > 40 ? `${name.slice(0, 25)}…${name.slice(-12)}` : name;

async function readOne(file: File): Promise<{ kind: Kind; text?: string } | { problem: string }> {
  const name = shorten(file.name);
  const head = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
  if (head.length === 0) return { problem: `${name} is empty.` };
  const kind = detectFile(file.name, head);
  if (kind === null) return { problem: `No tool here opens ${name}.` };
  if (kind !== 'read') return { kind };
  if (file.size > MAX_TEXT_BYTES)
    return { problem: `${name} is larger than 10 MB. Open it in the tool itself.` };
  const text = await file.text();
  const found = detectTextFile(file.name, text);
  return found ? { kind: found, text } : { problem: `${name} is empty.` };
}

export async function readFiles(files: readonly File[]): Promise<Reading> {
  const [first, second] = files;
  if (!first) return { problem: 'No file was found in what you dropped.' };
  const read = [];
  for (const file of files) {
    const one = await readOne(file);
    if ('problem' in one) return one;
    read.push(one);
  }
  const kinds = new Set(read.map((r) => r.kind));
  const kind = read[0]?.kind as Kind;
  const texts = read.flatMap((r) => r.text ?? []);
  if (files.length === 1)
    return {
      kind,
      title: `${shorten(first.name)} looks like ${LABELS[kind]}.`,
      given: texts.length ? { texts } : { texts: [], files: [first] },
    };
  if (texts.length === 2 && files.length === 2 && second)
    return {
      kind: kinds.size === 1 && kind === 'json' ? 'json' : 'text',
      title: `Compare ${shorten(first.name)} with ${shorten(second.name)}?`,
      given: { texts },
    };
  const plural = SEVERAL[kind];
  if (kinds.size > 1 || !plural)
    return {
      problem: 'Several files work for images and PDFs of one kind, or for two texts to compare.',
    };
  return { kind, title: `${files.length} ${plural}.`, given: { texts: [], files } };
}

export function readText(text: string): Reading {
  const kind = detectText(text);
  if (!kind) return { problem: 'There is no text in the clipboard.' };
  return { kind, title: `This looks like ${LABELS[kind]}.`, given: { texts: [text] } };
}

/** Two texts go to the tools that compare; several files only to tools that take several. */
export function toolsFor(
  { kind, given }: Pick<Found, 'kind' | 'given'>,
  fitting: Record<Kind, FittingTool[]>,
): FittingTool[] {
  if (given.texts.length === 2) {
    const compare = fitting[kind].filter((t) => /-diff$/.test(t.slug));
    return kind === 'json'
      ? [...compare, ...fitting.text.filter((t) => t.slug === 'text-diff')]
      : compare;
  }
  const several = (given.files?.length ?? 0) > 1;
  const tools = fitting[kind].filter((t) => !several || !t.single);
  // Merging is what people do with several PDFs.
  return several
    ? tools.sort((a, b) => Number(b.slug === 'merge-pdf') - Number(a.slug === 'merge-pdf'))
    : tools;
}

export function initFit(root: HTMLElement): void {
  const answer = root.querySelector<HTMLElement>('[data-fit-answer]');
  const field = root.querySelector<HTMLInputElement>('input[type=file]');
  const choose = root.querySelector<HTMLButtonElement>('[data-fit-choose]');
  const pasteButton = root.querySelector<HTMLButtonElement>('[data-fit-paste]');
  if (!answer || !field || !choose || !pasteButton) return;
  const fitting = JSON.parse(root.dataset['fitting'] ?? '{}') as Record<Kind, FittingTool[]>;
  let latest = 0;

  const say = (text: string) => answer.replaceChildren(el('p', { class: 'text-body-sm' }, text));

  function show(reading: Reading): void {
    if (!answer) return;
    if ('problem' in reading) return say(reading.problem);
    const { given } = reading;
    const tools = toolsFor(reading, fitting);
    const buttons = tools.map((tool) => {
      if (tool.empty)
        return el('a', { href: `/${tool.slug}`, class: buttonClass('secondary', 'sm') }, tool.name);
      const button = el(
        'button',
        { type: 'button', class: buttonClass('secondary', 'sm') },
        tool.name,
      );
      button.addEventListener('click', () => {
        // The code of the tool pages loads only when it is needed.
        import('./tool-page')
          .then(({ openFromHere }) => openFromHere(tool.slug, given))
          .catch(() =>
            say(`${tool.name} could not be opened. Check your connection and try again.`),
          );
      });
      return button;
    });
    const empty = tools.filter((t) => t.empty).map((t) => t.name);
    answer.replaceChildren(
      el('p', { class: 'text-label-lg wrap-anywhere text-on-surface' }, reading.title),
      el('div', { class: 'flex flex-wrap gap-xs' }, ...buttons),
      (empty.length > 0 &&
        el(
          'p',
          { class: 'text-body-sm text-on-surface-secondary' },
          `${empty.join(' and ')} ${empty.length > 1 ? 'open' : 'opens'} empty for your security. Paste the text again there.`,
        )) ||
        '',
    );
  }
  async function take(reading: () => Reading | Promise<Reading>): Promise<void> {
    const mine = ++latest;
    const result = await Promise.resolve()
      .then(reading)
      .catch((): Reading => ({ problem: 'The file could not be read.' }));
    if (mine === latest) show(result);
  }

  choose.addEventListener('click', () => field.click());
  field.addEventListener('change', () => {
    const files = [...(field.files ?? [])];
    field.value = '';
    if (files.length) void take(() => readFiles(files));
  });
  pasteButton.addEventListener('click', () => {
    void take(async () => {
      try {
        return readText(await navigator.clipboard.readText());
      } catch {
        return {
          problem: 'The browser blocked the clipboard. Press Ctrl+V or ⌘V on this page instead.',
        };
      }
    });
  });

  // The listeners are on the document, so they check that the homepage is still the page shown.
  const isBusyElsewhere = (target: EventTarget | null) =>
    !root.isConnected || !!(target as Element | null)?.closest?.('input, textarea, dialog');
  document.addEventListener('paste', (e) => {
    if (isBusyElsewhere(e.target) || !e.clipboardData) return;
    const files = [...e.clipboardData.files];
    const text = e.clipboardData.getData('text/plain');
    if (files.length === 0 && !text) return;
    e.preventDefault();
    void take(() => (files.length ? readFiles(files) : readText(text)));
    root.scrollIntoView({ block: 'nearest' });
  });
  const mark = (on: boolean) => root.toggleAttribute('data-over', on);
  document.addEventListener('dragover', (e) => {
    if (!root.isConnected || !e.dataTransfer?.types.includes('Files')) return;
    e.preventDefault();
    mark(true);
  });
  document.addEventListener('dragleave', (e) => {
    if (!e.relatedTarget) mark(false);
  });
  document.addEventListener('drop', (e) => {
    if (!root.isConnected || !e.dataTransfer?.types.includes('Files')) return;
    e.preventDefault();
    mark(false);
    const files = [...e.dataTransfer.files];
    void take(() => readFiles(files));
    root.scrollIntoView({ block: 'nearest' });
  });
}
