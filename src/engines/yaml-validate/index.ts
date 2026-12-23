import type { Diagnostic, Engine } from '../../workspace/contracts';
import { textLocation } from '../json-shared/location';
import {
  parseYamlDocuments,
  type YamlDocument,
  type YamlNode,
  type YamlScalarNode,
} from '../yaml-shared/parser';

/** Every code this engine can return; the documentation audit checks that each is explained. */
export const YAML_VALIDATOR_CODES = [
  'YAML_EMPTY_INPUT',
  'YAML_TAB_INDENT',
  'YAML_BAD_INDENT',
  'YAML_UNCLOSED_STRING',
  'YAML_UNCLOSED_FLOW',
  'YAML_INVALID_ESCAPE',
  'YAML_UNKNOWN_ALIAS',
  'YAML_SYNTAX_ERROR',
  'YAML_INVALID_ANCHOR',
  'YAML_INVALID_ALIAS',
  'YAML_INVALID_TAG',
  'YAML_EOF',
  'YAML_DUPLICATE_KEY',
  'YAML_11_BOOLEAN',
  'YAML_11_NUMBER',
  'YAML_DROPPED_ZERO',
  'YAML_ONLY_TEXT',
  'YAML_UNQUOTED_TEMPLATE',
  'YAML_MORE_WARNINGS',
  'INPUT_TOO_LARGE',
  'INPUT_TOO_DEEP',
  'INPUT_TOO_COMPLEX',
] as const;
type Code = (typeof YAML_VALIDATOR_CODES)[number];

export const MAX_LISTED_WARNINGS = 50;

/** Words that YAML 1.1 parsers read as true or false. They leave `y` and `n` alone in practice. */
const BOOLEAN_WORD = /^(?:yes|Yes|YES|no|No|NO|on|On|ON|off|Off|OFF)$/;

/** How a YAML 1.1 parser reads an unquoted value, when YAML 1.2 reads something else. */
function yaml11Number(raw: string): string | null {
  const sign = raw.startsWith('-') ? '-' : '';
  const digits = raw.replace(/^[-+]/, '');
  // 07 is 7 in both versions.
  if (/^0[0-7_]+$/.test(digits) && !/^[0_]*[0-7]_*$/.test(digits)) {
    const value = BigInt(`0o${digits.replaceAll('_', '')}`);
    return `the octal number ${sign}${value}`;
  }
  if (/^[1-9][0-9_]*(?::[0-5]?[0-9])+$/.test(digits)) {
    const value = digits
      .replaceAll('_', '')
      .split(':')
      .reduce((sum, part) => sum * 60n + BigInt(part), 0n);
    return `the base 60 number ${sign}${value}`;
  }
  if (/^[1-9][0-9]*_[0-9_]*$/.test(digits))
    return `the number ${sign}${digits.replaceAll('_', '')}`;
  return null;
}

/** `null` when another YAML version or the reader would see the same value. */
function doubt(node: YamlScalarNode, isKey: boolean): { code: Code; message: string } | null {
  const { raw } = node;
  if (node.style !== 'plain' || node.explicitTag || raw.length > 60) return null;
  const quoted = `Write "${raw}" in quotes`;
  if (BOOLEAN_WORD.test(raw)) {
    const value = /^(?:yes|on)$/i.test(raw);
    return {
      code: 'YAML_11_BOOLEAN',
      message: `YAML 1.2 reads ${raw} as text, but older parsers such as PyYAML read it as ${value}. ${quoted} for text${isKey ? '' : `, or use ${value}`}.`,
    };
  }
  const number = yaml11Number(raw);
  if (number) {
    const now =
      node.resolvedType === 'int' ? `the number ${BigInt(raw.replace(/^\+/, ''))}` : 'text';
    return {
      code: 'YAML_11_NUMBER',
      message: `YAML 1.2 reads ${raw} as ${now}, but older parsers such as PyYAML read it as ${number}. ${quoted} to get the same text everywhere.`,
    };
  }
  if (!isKey && /^\d+\.\d*[1-9]0+$/.test(raw))
    return {
      code: 'YAML_DROPPED_ZERO',
      message: `${raw} is a number, so it becomes ${raw.replace(/0+$/, '')}. ${quoted} if it is a version.`,
    };
  return null;
}

/**
 * The shared parser takes some values as text that YAML does not allow without quotes. A formatter
 * can live with that, a validator cannot. Returns what is wrong with an unquoted value.
 */
function plainProblem(raw: string, inline: boolean): string | null {
  if (/^-(?:\s|$)/.test(raw))
    return 'A list cannot start on the line of its key. Move the - to the next line.';
  if (/^\?\s/.test(raw)) return 'The ? of a key cannot follow a colon. Put the value in quotes.';
  const first = raw.charAt(0);
  if (first !== '' && '@`%,[]{}|>&*!"\'#'.includes(first))
    return `An unquoted value cannot start with ${first}. Put it in quotes: ${raw.slice(0, 40)}`;
  if (inline && /[[\]{}]/.test(raw))
    return `Inside brackets, an unquoted value cannot contain [ ] { or }. Check the brackets, or put quotes around ${raw.slice(0, 40)}`;
  return null;
}

interface Summary {
  warnings: Finding[];
  /** The first problem that makes the document invalid although it could be parsed. */
  error: Finding | null;
  values: number;
  depth: number;
  anchors: number;
  aliases: number;
  tags: Set<string>;
}

/** A finding; its line and column are worked out only if it is shown. */
interface Finding {
  code: Code;
  message: string;
  offset: number;
}

/**
 * The parser gives a value the position of its entry. This finds the value itself: the tree is
 * visited in the order of the file, so each text is the next one after the previous.
 */
class Locator {
  private cursor = 0;
  constructor(private readonly input: string) {}

  find(from: number, text: string): number {
    const start = Math.max(this.cursor, from);
    const near = this.input.slice(start, start + 2_000);
    for (let i = near.indexOf(text); i >= 0 && text !== ''; i = near.indexOf(text, i + 1)) {
      const before = near.slice(near.lastIndexOf('\n', i) + 1, i);
      if (!/(?:^|[\s[{,:])$/.test(before) || /(?:^|\s)#/.test(before)) continue;
      this.cursor = start + i + text.length;
      return start + i;
    }
    return start;
  }
}

const isEmpty = (node: YamlNode): boolean =>
  node.kind === 'scalar' &&
  node.style === 'plain' &&
  node.raw === '' &&
  !node.anchor &&
  !node.explicitTag;
const gap = (offset: number): Finding => ({
  code: 'YAML_SYNTAX_ERROR',
  message: 'An inline list or mapping has a comma with nothing before it.',
  offset,
});

/** GitHub Actions names its trigger `on`, and reads it as text. */
const isGitHubWorkflow = (root: YamlNode): boolean =>
  root.kind === 'map' &&
  root.entries.some((e) => e.key.kind === 'scalar' && e.key.value === 'jobs');

/** Nesting is limited to 250 levels by the parser, so recursion is safe. */
function inspect(doc: YamlDocument, locator: Locator, summary: Summary): void {
  const names = new Set<string>();
  const workflow = isGitHubWorkflow(doc.root);
  const visit = (node: YamlNode, depth: number, isKey: boolean, inline = false): void => {
    const start = node.pos.offset;
    summary.depth = Math.max(summary.depth, depth);
    if (node.anchor) {
      names.add(node.anchor);
      summary.anchors++;
    }
    const tag = node.explicitTag;
    if (tag && !tag.startsWith('!!')) {
      summary.tags.add(tag);
      // A tag can stand before the position of a value that starts on the next line.
      const offset = locator.find(0, tag);
      if (/[[\]{},]/.test(tag))
        summary.error ??= {
          code: 'YAML_INVALID_TAG',
          message: `The tag ${tag.slice(0, 40)} contains a bracket or comma. Put a space after the tag.`,
          offset,
        };
    }
    if ((node.kind === 'seq' || node.kind === 'map') && node.flow)
      locator.find(start, node.kind === 'seq' ? '[' : '{');
    if (node.kind === 'alias') {
      summary.aliases++;
      const offset = locator.find(start, `*${node.name}`);
      if (!names.has(node.name))
        summary.error ??= {
          code: 'YAML_UNKNOWN_ALIAS',
          message: `The alias *${node.name} has no matching &${node.name} before it in this document.`,
          offset,
        };
    } else if (node.kind === 'scalar') {
      if (!isKey) summary.values++;
      const offset = locator.find(start, node.source ?? node.raw);
      const problem = node.style === 'plain' ? plainProblem(node.raw, inline) : null;
      if (problem) summary.error ??= { code: 'YAML_SYNTAX_ERROR', message: problem, offset };
      const found = doubt(node, isKey);
      if (found && !(workflow && isKey && depth === 1 && node.raw === 'on'))
        summary.warnings.push({ ...found, offset });
    } else if (node.kind === 'seq') {
      for (const { value } of node.items) {
        if (node.flow && isEmpty(value)) summary.error ??= gap(locator.find(start, ''));
        visit(value, depth + 1, false, node.flow);
      }
    } else
      for (const { key, value } of node.entries) {
        if (node.flow && isEmpty(key) && isEmpty(value))
          summary.error ??= gap(locator.find(start, ''));
        visit(key, depth + 1, true, node.flow);
        visit(value, depth + 1, false, node.flow);
      }
  };
  visit(doc.root, 0, false);

  const { root } = doc;
  if (root.kind === 'scalar' && root.style === 'plain' && /^[^\s:]+:\S/.test(root.raw))
    summary.warnings.push({
      code: 'YAML_ONLY_TEXT',
      message:
        'The whole document is one piece of text, not keys and values. A key needs a space after its colon, as in port: 8080.',
      offset: root.pos.offset,
    });
}

const count = (n: number, one: string, many = `${one}s`): string =>
  `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

function describe(root: YamlNode): string {
  if (root.kind === 'map') return `mapping with ${count(root.entries.length, 'key')}`;
  if (root.kind === 'seq') return `list with ${count(root.items.length, 'item')}`;
  if (root.kind === 'alias') return 'alias';
  return root.resolvedType === 'null' ? 'empty' : 'single value';
}

/** Checks syntax and points out values that YAML versions read differently. Never changes the text. */
export const engine: Engine<unknown> = (input, _options, ctx) => {
  const show = (severity: Diagnostic['severity'], { code, message, offset }: Finding) => ({
    severity,
    code,
    message,
    ...textLocation(input, offset),
  });
  const fail = (finding: Finding) => ({ ok: false, diagnostics: [show('error', finding)] });

  if (/^\uFEFF?\s*$/.test(input))
    return fail({ code: 'YAML_EMPTY_INPUT', message: 'There is no YAML to check.', offset: 0 });
  const parsed = parseYamlDocuments(input, ctx, { customTags: true });
  if (!parsed.ok) return parsed;

  const { documents } = parsed;
  const summary: Summary = {
    warnings: parsed.diagnostics.map((d) => ({ ...d, code: d.code as Code })),
    error: null,
    values: 0,
    depth: 0,
    anchors: 0,
    aliases: 0,
    tags: new Set(),
  };
  const locator = new Locator(input);
  for (const doc of documents) inspect(doc, locator, summary);
  if (summary.error) return fail(summary.error);

  const warnings = summary.warnings.sort((a, b) => a.offset - b.offset);
  const listed = warnings.slice(0, MAX_LISTED_WARNINGS);
  const next = warnings[MAX_LISTED_WARNINGS];
  if (next)
    listed.push({
      code: 'YAML_MORE_WARNINGS',
      message: `${count(warnings.length - listed.length, 'more warning')} not listed. The next one is here.`,
      offset: next.offset,
    });

  const lines = [
    warnings.length
      ? `The YAML syntax is valid, with ${count(warnings.length, 'warning')}.`
      : 'The YAML syntax is valid.',
    'Field names and allowed values were not checked.',
    '',
    `Documents: ${documents.length.toLocaleString('en-US')}`,
    ...documents.slice(0, 20).map((d, i) => `Document ${i + 1}: ${describe(d.root)}`),
    ...(documents.length > 20 ? [`… and ${count(documents.length - 20, 'more document')}`] : []),
    `Values: ${summary.values.toLocaleString('en-US')}`,
    `Deepest level: ${summary.depth}`,
  ];
  if (summary.anchors || summary.aliases)
    lines.push(`Anchors: ${summary.anchors}, aliases: ${summary.aliases}`);
  if (summary.tags.size)
    lines.push(
      `Custom tags: ${[...summary.tags].slice(0, 10).join(', ')} (accepted; only your program knows their meaning)`,
    );
  return { ok: true, output: lines.join('\n'), diagnostics: listed.map((w) => show('warning', w)) };
};
