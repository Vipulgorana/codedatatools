/**
 * Hands the text or the files of one tool to the next while the page stays open (ADR-073). Everything here lives
 * in memory: nothing is stored, sent or put into the address or the browser history (AGENTS R8).
 */
export interface OpenTarget {
  slug: string;
  name: string;
  /** Takes one file at a time. */
  single?: true;
}

export interface Handover {
  /** One text, or two for the tools that compare. */
  texts: readonly string[];
  /** Image and PDF tools hand over files instead (ADR-102). */
  files?: readonly File[];
  /** Name of the tool that the text came from; absent on the way back. */
  from?: string;
  /** The browser extension opened this page for a text selected elsewhere (ADR-100). */
  selection?: 'filled' | 'unread';
}

type Opener = (slug: string, given: Handover) => Promise<void>;

let targets: readonly OpenTarget[] = [];
let incoming: Handover | undefined;
type Input = Pick<Handover, 'texts' | 'files'>;
let read: (() => Input) | undefined;
let opener: Opener | undefined;

export const setTargets = (next: readonly OpenTarget[]): void => {
  targets = next;
};
export const getTargets = (): readonly OpenTarget[] => targets;

export const offer = (given: Handover | undefined): void => {
  incoming = given;
};
/** Only the first workspace gets the text, so a reset does not bring it back. */
export function take(): Handover | undefined {
  const given = incoming;
  incoming = undefined;
  return given;
}

/** For tools that start with files. A text that waits for another workspace stays. */
export function takeFiles(): { files: readonly File[]; from?: string | undefined } | undefined {
  const files = incoming?.files;
  return files?.length ? { files, from: take()?.from } : undefined;
}

/** The workspace on the page says how to read its input, which the way back needs. */
export function provideInput(reader: () => Input): () => void {
  read = reader;
  return () => {
    if (read === reader) read = undefined;
  };
}
export const currentInput = (): Input => read?.() ?? { texts: [] };

export const setOpener = (next: Opener): void => {
  opener = next;
};
export function openInTool(slug: string, given: Handover): Promise<void> {
  return opener ? opener(slug, given) : Promise.reject(new Error('Not ready yet.'));
}
