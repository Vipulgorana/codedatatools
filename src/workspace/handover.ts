/**
 * Hands the text of one tool to the next while the page stays open (ADR-073). Everything here lives
 * in memory: nothing is stored, sent or put into the address or the browser history (AGENTS R8).
 */
export interface OpenTarget {
  slug: string;
  name: string;
}

export interface Handover {
  /** One text, or two for the tools that compare. */
  texts: readonly string[];
  /** Name of the tool that the text came from; absent on the way back. */
  from?: string;
  /** The browser extension opened this page for a text selected elsewhere (ADR-100). */
  selection?: 'filled' | 'unread';
}

type Opener = (slug: string, given: Handover) => Promise<void>;

let targets: readonly OpenTarget[] = [];
let incoming: Handover | undefined;
let read: (() => readonly string[]) | undefined;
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

/** The workspace on the page says how to read its input, which the way back needs. */
export function provideTexts(reader: () => readonly string[]): () => void {
  read = reader;
  return () => {
    if (read === reader) read = undefined;
  };
}
export const currentTexts = (): readonly string[] => read?.() ?? [];

export const setOpener = (next: Opener): void => {
  opener = next;
};
export function openInTool(slug: string, given: Handover): Promise<void> {
  return opener ? opener(slug, given) : Promise.reject(new Error('Not ready yet.'));
}
