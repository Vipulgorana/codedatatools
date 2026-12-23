import type { Diagnostic, EngineContext, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { utf8ByteLength } from '../../workspace/utf8';
import {
  isWhitespaceOnlyXmlText,
  parseXmlDocument,
  XML_MAX_OUTPUT_BYTES,
  type XmlChildNode,
  type XmlElement,
} from './parser';

export interface XmlSerializeOptions {
  mode: 'format' | 'minify';
  indentUnit?: string;
  removeComments?: boolean;
  maxOutputBytes?: number;
}

function hasMixedContent(el: XmlElement): boolean {
  let hasElement = false;
  let hasNonWsText = false;
  let hasWsOnlyTextBetweenSiblings = false;
  for (const ch of el.children) {
    if (ch.kind === 'element') hasElement = true;
    else if (ch.kind === 'cdata') hasNonWsText = true;
    else if (ch.kind === 'text') {
      if (!isWhitespaceOnlyXmlText(ch.raw)) hasNonWsText = true;
      else hasWsOnlyTextBetweenSiblings = true;
    }
  }
  // If both elements and non-whitespace text (or CDATA) exist, preserve whitespace conservatively.
  if (hasElement && hasNonWsText) return true;
  void hasWsOnlyTextBetweenSiblings;
  return false;
}

/**
 * Children without layout white space. For the minifier, a space on one line between two elements,
 * as in `<b>A</b> <i>B</i>`, may separate words and is kept; white space with a line break is
 * indentation. The formatter replaces both with a line break, so the elements stay apart.
 */
function withoutLayoutSpace(
  children: readonly XmlChildNode[],
  keepSpaces: boolean,
): XmlChildNode[] {
  const out: XmlChildNode[] = [];
  let sinceElement: XmlChildNode[] = [];
  let seenElement = false;
  const flush = (beforeElement: boolean) => {
    const spaces = sinceElement.filter((c) => c.kind === 'text');
    const keep =
      keepSpaces && seenElement && beforeElement && !spaces.some((c) => /[\r\n]/.test(c.raw));
    out.push(...(keep ? sinceElement : sinceElement.filter((c) => c.kind !== 'text')));
    sinceElement = [];
  };
  for (const ch of children) {
    if (ch.kind === 'element') {
      flush(true);
      out.push(ch);
      seenElement = true;
    } else {
      sinceElement.push(ch);
    }
  }
  flush(false);
  return out;
}

function renderOpenTag(el: XmlElement, selfClose: boolean): string {
  if (el.attributes.length === 0) return selfClose ? `<${el.name}/>` : `<${el.name}>`;
  const attrs = el.attributes.map((a) => `${a.name}=${a.quote}${a.rawValue}${a.quote}`).join(' ');
  return selfClose ? `<${el.name} ${attrs}/>` : `<${el.name} ${attrs}>`;
}

/**
 * Shared iterative XML formatter and minifier preserving declarations, PIs, CDATA,
 * `xml:space="preserve"` subtrees, leaf text content, and mixed-content whitespace.
 */
export function serializeXml(
  input: string,
  options: XmlSerializeOptions,
  ctx?: EngineContext,
): EngineResult {
  const parsed = parseXmlDocument(input, undefined, ctx);
  if (!parsed.ok) return parsed;

  const doc = parsed.document;
  const maxOutputBytes = options.maxOutputBytes ?? XML_MAX_OUTPUT_BYTES;
  const indentUnit = options.indentUnit ?? '  ';
  const removeComments = options.mode === 'minify' && (options.removeComments ?? false);

  const chunks: string[] = [];
  let approxBytes = 0;

  const pushChunk = (s: string): Diagnostic | null => {
    if (s.length === 0) return null;
    approxBytes += utf8ByteLength(s);
    if (approxBytes > maxOutputBytes) {
      return {
        severity: 'error',
        code: 'OUTPUT_TOO_LARGE',
        message: `Serialized XML exceeds the ${formatBytes(maxOutputBytes)} output limit.`,
        line: 1,
        column: 1,
        offset: 0,
      };
    }
    chunks.push(s);
    return null;
  };

  if (doc.declaration) {
    const err = pushChunk(doc.declaration.raw);
    if (err) return { ok: false, diagnostics: [err] };
    if (options.mode === 'format') {
      const nlErr = pushChunk('\n');
      if (nlErr) return { ok: false, diagnostics: [nlErr] };
    }
  }

  for (const node of doc.prolog) {
    if (removeComments && node.kind === 'comment') continue;
    const err = pushChunk(node.raw);
    if (err) return { ok: false, diagnostics: [err] };
    if (options.mode === 'format') {
      const nlErr = pushChunk('\n');
      if (nlErr) return { ok: false, diagnostics: [nlErr] };
    }
  }

  type Frame =
    | { type: 'node'; node: XmlChildNode; depth: number; preserveInline: boolean }
    | { type: 'close'; name: string; depth: number; preserveInline: boolean; indentClose: boolean }
    | { type: 'newline-indent'; depth: number };

  const stack: Frame[] = [{ type: 'node', node: doc.root, depth: 0, preserveInline: false }];

  while (stack.length > 0) {
    const frame = stack.pop();
    if (!frame) break;

    if (frame.type === 'newline-indent') {
      const err = pushChunk('\n' + indentUnit.repeat(frame.depth));
      if (err) return { ok: false, diagnostics: [err] };
      continue;
    }

    if (frame.type === 'close') {
      const prefix =
        options.mode === 'format' && !frame.preserveInline && frame.indentClose
          ? '\n' + indentUnit.repeat(frame.depth)
          : '';
      const err = pushChunk(`${prefix}</${frame.name}>`);
      if (err) return { ok: false, diagnostics: [err] };
      continue;
    }

    const node = frame.node;
    if (node.kind === 'comment') {
      if (removeComments) continue;
      const err = pushChunk(node.raw);
      if (err) return { ok: false, diagnostics: [err] };
      continue;
    }
    if (node.kind === 'pi' || node.kind === 'cdata' || node.kind === 'text') {
      const err = pushChunk(node.raw);
      if (err) return { ok: false, diagnostics: [err] };
      continue;
    }

    // Element node
    const el = node;
    const hasSignificantChildren =
      options.mode === 'minify' && removeComments
        ? el.children.some((c) => c.kind !== 'comment')
        : el.children.length > 0;

    if (el.selfClosing && el.children.length === 0) {
      const err = pushChunk(renderOpenTag(el, true));
      if (err) return { ok: false, diagnostics: [err] };
      continue;
    }

    if (!hasSignificantChildren) {
      const err = pushChunk(`${renderOpenTag(el, false)}</${el.name}>`);
      if (err) return { ok: false, diagnostics: [err] };
      continue;
    }

    const openErr = pushChunk(renderOpenTag(el, false));
    if (openErr) return { ok: false, diagnostics: [openErr] };

    const mixed = hasMixedContent(el);
    const keepInline = frame.preserveInline || el.preserveSpace || mixed;

    if (keepInline) {
      // Preserve every child text/CDATA/comment/element verbatim inside mixed or xml:space="preserve"
      stack.push({
        type: 'close',
        name: el.name,
        depth: frame.depth,
        preserveInline: true,
        indentClose: false,
      });
      for (let k = el.children.length - 1; k >= 0; k--) {
        const ch = el.children[k];
        if (!ch) continue;
        if (removeComments && ch.kind === 'comment') continue;
        stack.push({ type: 'node', node: ch, depth: frame.depth + 1, preserveInline: true });
      }
      continue;
    }

    // Leaf text/CDATA only (no element/comment/PI siblings): emit text verbatim inline!
    const structuralChildren = el.children.filter((ch) => {
      if (removeComments && ch.kind === 'comment') return false;
      if (ch.kind === 'text' && isWhitespaceOnlyXmlText(ch.raw)) return false;
      return true;
    });

    const onlyInlineLeaf = structuralChildren.every(
      (ch) => ch.kind === 'text' || ch.kind === 'cdata',
    );
    if (onlyInlineLeaf) {
      stack.push({
        type: 'close',
        name: el.name,
        depth: frame.depth,
        preserveInline: true,
        indentClose: false,
      });
      for (let k = el.children.length - 1; k >= 0; k--) {
        const ch = el.children[k];
        if (!ch) continue;
        if (removeComments && ch.kind === 'comment') continue;
        stack.push({ type: 'node', node: ch, depth: frame.depth + 1, preserveInline: true });
      }
      continue;
    }

    // Element/comment/PI container (pure structural whitespace safely strips/indents)
    const filtered = withoutLayoutSpace(
      removeComments ? el.children.filter((ch) => ch.kind !== 'comment') : el.children,
      options.mode === 'minify',
    );

    stack.push({
      type: 'close',
      name: el.name,
      depth: frame.depth,
      preserveInline: false,
      indentClose: filtered.length > 0,
    });
    for (let k = filtered.length - 1; k >= 0; k--) {
      const ch = filtered[k];
      if (!ch) continue;
      stack.push({ type: 'node', node: ch, depth: frame.depth + 1, preserveInline: false });
      if (options.mode === 'format') {
        stack.push({ type: 'newline-indent', depth: frame.depth + 1 });
      }
    }
  }

  for (const node of doc.epilog) {
    if (removeComments && node.kind === 'comment') continue;
    if (options.mode === 'format') {
      const nlErr = pushChunk('\n');
      if (nlErr) return { ok: false, diagnostics: [nlErr] };
    }
    const err = pushChunk(node.raw);
    if (err) return { ok: false, diagnostics: [err] };
  }

  return { ok: true, output: chunks.join(''), diagnostics: parsed.diagnostics };
}
