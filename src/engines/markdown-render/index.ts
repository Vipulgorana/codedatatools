import { formatBytes } from '../../workspace/format';
import type { Diagnostic, Engine } from '../../workspace/contracts';
import { utf8ByteLength } from '../../workspace/utf8';
import type { Block } from './ast';
import { MAX_BLOCK_DEPTH, MAX_NODES, parseMarkdown, TooComplexError } from './blocks';
import { blocksHtml, escapeHtml, plainText } from './html';

export const MARKDOWN_HARD_BYTES = 2_000_000;

export interface MarkdownOptions {
  /** `text` shows HTML in the source as text; `raw` copies it into the HTML output. */
  html?: 'text' | 'raw';
  /** `fragment` is the content only; `page` is a complete HTML document. */
  document?: 'fragment' | 'page';
}

/** Structured result for the preview. It does not depend on the options. */
export interface MarkdownData {
  blocks: Block[];
  nodes: number;
}

/** Every code this engine can return; the documentation audit checks that each is explained. */
export const MARKDOWN_ERROR_CODES = [
  'INPUT_TOO_LARGE',
  'INPUT_TOO_COMPLEX',
  'MARKDOWN_NESTING_LIMIT',
] as const;

const diagnostic = (
  severity: Diagnostic['severity'],
  code: (typeof MARKDOWN_ERROR_CODES)[number],
  message: string,
): Diagnostic => ({ severity, code, message, line: 1, column: 1, offset: 0 });

function page(blocks: readonly Block[], body: string): string {
  const heading = blocks.find((b) => b.type === 'heading');
  const title = heading?.type === 'heading' ? plainText(heading.children).trim() : '';
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title || 'Document')}</title>
</head>
<body>
${body}</body>
</html>
`;
}

/** Markdown to HTML text, plus the document tree that the preview draws (ADR-055). */
export const engine: Engine<unknown> = (input, rawOptions) => {
  if (utf8ByteLength(input) > MARKDOWN_HARD_BYTES)
    return {
      ok: false,
      diagnostics: [
        diagnostic(
          'error',
          'INPUT_TOO_LARGE',
          `The input is larger than the ${formatBytes(MARKDOWN_HARD_BYTES)} limit.`,
        ),
      ],
    };
  const options = (rawOptions ?? {}) as MarkdownOptions;
  try {
    const { blocks, nodes, tooDeep } = parseMarkdown(input.replace(/^\uFEFF/, ''));
    const body = blocksHtml(blocks, { raw: options.html === 'raw' });
    const data: MarkdownData = { blocks, nodes };
    return {
      ok: true,
      output: options.document === 'page' ? page(blocks, body) : body,
      data,
      diagnostics: tooDeep
        ? [
            diagnostic(
              'warning',
              'MARKDOWN_NESTING_LIMIT',
              `Quotes, lists or emphasis are nested more than ${MAX_BLOCK_DEPTH} levels deep. Deeper levels are shown without their formatting.`,
            ),
          ]
        : [],
    };
  } catch (e) {
    if (!(e instanceof TooComplexError)) throw e;
    return {
      ok: false,
      diagnostics: [
        diagnostic(
          'error',
          'INPUT_TOO_COMPLEX',
          `The document has more than ${MAX_NODES.toLocaleString('en-US')} elements.`,
        ),
      ],
    };
  }
};
