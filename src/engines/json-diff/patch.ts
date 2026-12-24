/** Changes that turn one JSON document into another, as a JSON Patch (RFC 6902). */
import { serializeCompactJson, type JsonAstNode } from '../json-shared/ast';
import { childPath, sameTextOf, type SameTextOptions } from './match';

type Operation =
  { op: 'remove'; path: string } | { op: 'add' | 'replace'; path: string; value: JsonAstNode };

/** JSON Pointer (RFC 6901). */
const pointer = (parent: string, key: string | number) =>
  `${parent}/${String(key).replaceAll('~', '~0').replaceAll('/', '~1')}`;

/** `undefined` if an object repeats a name, because a pointer cannot say which copy it means. */
function operations(
  left: JsonAstNode,
  right: JsonAstNode,
  options: SameTextOptions,
): Operation[] | undefined {
  const textOf = sameTextOf(options);
  const found: Operation[] = [];
  let repeated = false;

  const compare = (l: JsonAstNode, r: JsonAstNode, at: string, path: string): void => {
    if (l.kind === 'object' && r.kind === 'object') {
      const lefts = new Map(l.members.map((m) => [m.key, m.value]));
      const rights = new Map(r.members.map((m) => [m.key, m.value]));
      if (lefts.size < l.members.length || rights.size < r.members.length) repeated = true;
      const used = (key: string) => !options.ignored?.(childPath(path, key), key);
      for (const [key, value] of lefts) {
        if (!used(key)) continue;
        const other = rights.get(key);
        if (other) compare(value, other, pointer(at, key), childPath(path, key));
        else found.push({ op: 'remove', path: pointer(at, key) });
      }
      for (const [key, value] of rights)
        if (used(key) && !lefts.has(key)) found.push({ op: 'add', path: pointer(at, key), value });
      return;
    }
    if (l.kind === 'array' && r.kind === 'array') {
      const a = l.items.map((item, i) => textOf(item, childPath(path, i)));
      const b = r.items.map((item, i) => textOf(item, childPath(path, i)));
      let start = 0;
      while (start < a.length && start < b.length && a[start] === b[start]) start++;
      let end = 0;
      while (
        end < Math.min(a.length, b.length) - start &&
        a[a.length - 1 - end] === b[b.length - 1 - end]
      )
        end++;
      const shared = Math.min(a.length, b.length) - end;
      for (let i = start; i < shared; i++) {
        const [li, ri] = [l.items[i], r.items[i]];
        if (li && ri) compare(li, ri, pointer(at, i), childPath(path, i));
      }
      // From the last one back, so that the positions stay valid.
      for (let i = a.length - end - 1; i >= shared; i--)
        found.push({ op: 'remove', path: pointer(at, i) });
      for (let i = shared; i < b.length - end; i++) {
        const value = r.items[i];
        if (value) found.push({ op: 'add', path: pointer(at, i), value });
      }
      return;
    }
    if (l.kind !== r.kind || textOf(l, path) !== textOf(r, path))
      found.push({ op: 'replace', path: at, value: r });
  };
  compare(left, right, '', '$');
  return repeated ? undefined : found;
}

/** The patch as JSON text, one operation per line, with numbers written as in the document. */
export function jsonPatch(
  left: JsonAstNode,
  right: JsonAstNode,
  options: SameTextOptions,
): string | undefined {
  const found = operations(left, right, options);
  if (!found) return undefined;
  if (found.length === 0) return '[]';
  const lines = found.map((o) => {
    const value = o.op === 'remove' ? '' : `, "value": ${serializeCompactJson(o.value)}`;
    return `  { "op": "${o.op}", "path": ${JSON.stringify(o.path)}${value} }`;
  });
  return `[\n${lines.join(',\n')}\n]`;
}
