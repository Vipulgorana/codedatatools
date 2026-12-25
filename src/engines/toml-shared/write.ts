import type { JsonAstNode } from '../json-shared/ast';

type ObjectNode = Extract<JsonAstNode, { kind: 'object' }>;

const DATE =
  /^(?:\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|1\d|2[0-8])(?:T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,9})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)?)?)$/;

const text = (value: string) =>
  JSON.stringify(value.toWellFormed()).replaceAll('\u007f', '\\u007F');
const key = (name: string) => (/^[\w-]+$/.test(name) ? name : text(name));

export interface TomlWriteOptions {
  /** Writes texts such as 2025-11-03 as TOML dates. */
  dates?: boolean;
}

/** Writes a JSON object as TOML. `dropped` gets the place of each null, which TOML does not have. */
export function writeToml(
  root: ObjectNode,
  options: TomlWriteOptions,
  dropped: (offset: number) => void,
): string {
  const lines: string[] = [];

  const inline = (node: JsonAstNode): string => {
    switch (node.kind) {
      case 'string':
        return options.dates && DATE.test(node.value) ? node.value : text(node.value);
      case 'array': {
        const items = kept(node.items).map(inline);
        const line = `[${items.join(', ')}]`;
        return line.length <= 80 || items.length < 2 || line.includes('\n')
          ? line
          : `[\n  ${items.join(',\n  ')},\n]`;
      }
      case 'object': {
        const members = present(node).map((m) => `${key(m.key)} = ${inlineFlat(m.value)}`);
        return members.length ? `{ ${members.join(', ')} }` : '{}';
      }
      default:
        return node.raw;
    }
  };
  /** TOML 1.0 has no line breaks inside { }, so lists stay on one line there. */
  const inlineFlat = (node: JsonAstNode): string =>
    node.kind === 'array' ? `[${kept(node.items).map(inlineFlat).join(', ')}]` : inline(node);

  const kept = (items: readonly JsonAstNode[]) =>
    items.filter((item) => {
      if (item.kind === 'null') dropped(item.offset);
      return item.kind !== 'null';
    });
  const present = (node: ObjectNode) => {
    // A name that JSON repeats keeps its last value, as in most JSON parsers.
    const last = new Map(node.members.map((m) => [m.key, m]));
    return [...last.values()].filter((m) => {
      if (m.value.kind === 'null') dropped(m.value.offset);
      return m.value.kind !== 'null';
    });
  };
  const isTables = (node: JsonAstNode) =>
    node.kind === 'array' && node.items.length > 0 && node.items.every((i) => i.kind === 'object');

  const table = (node: ObjectNode, path: readonly string[], many: boolean): void => {
    const members = present(node);
    const nested = members.filter((m) => m.value.kind === 'object' || isTables(m.value));
    const plain = members.filter((m) => !nested.includes(m));
    // [a] is not needed when it only leads to [a.b].
    if (path.length && (many || plain.length || !nested.length)) {
      if (lines.length) lines.push('');
      lines.push(many ? `[[${path.join('.')}]]` : `[${path.join('.')}]`);
    }
    for (const m of plain) lines.push(`${key(m.key)} = ${inline(m.value)}`);
    for (const m of nested) {
      const below = [...path, key(m.key)];
      if (m.value.kind === 'object') table(m.value, below, false);
      else if (m.value.kind === 'array')
        for (const item of m.value.items) if (item.kind === 'object') table(item, below, true);
    }
  };
  table(root, [], false);
  return lines.length ? `${lines.join('\n')}\n` : '';
}
