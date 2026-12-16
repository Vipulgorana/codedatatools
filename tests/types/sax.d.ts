declare module 'sax' {
  export interface SaxTag {
    name: string;
    attributes: Record<string, string>;
    isSelfClosing: boolean;
  }

  export interface SaxParser {
    onerror: ((err: Error) => void) | null;
    onopentag: ((tag: SaxTag) => void) | null;
    onclosetag: ((tagName: string) => void) | null;
    ontext: ((text: string) => void) | null;
    write(chunk: string): this;
    close(): this;
  }

  export function parser(strict?: boolean, opt?: Record<string, unknown>): SaxParser;
}
