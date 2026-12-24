/** Which list items belong together, and which fields a comparison leaves out. */
import type { JsonAstNode } from '../json-shared/ast';
import { canonicalNumericKey } from './numbers';

export type DiffListMode = 'position' | 'any-order' | 'field';

const IDENT_KEY_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

export function childPath(parent: string, keyOrIndex: string | number): string {
  if (typeof keyOrIndex === 'number') return `${parent}[${keyOrIndex}]`;
  if (IDENT_KEY_RE.test(keyOrIndex)) return `${parent}.${keyOrIndex}`;
  return `${parent}[${JSON.stringify(keyOrIndex)}]`;
}

export type IsIgnored = (path: string, name: string | undefined) => boolean;

/**
 * `updatedAt, $.meta.id, $.users[*].token`: a name leaves out that field everywhere, a path only at
 * that place. `[*]` stands for any list position.
 */
export function ignoredFields(list: string): IsIgnored | undefined {
  const rules = list
    .split(/[,\n]/)
    .map((rule) => rule.trim())
    .filter(Boolean);
  if (rules.length === 0) return undefined;
  const isPath = (rule: string) => /^\$[.[]/.test(rule);
  const names = new Set(rules.filter((rule) => !isPath(rule)));
  const paths = new Set(rules.filter(isPath));
  const wildcards = [...paths].some((rule) => rule.includes('[*]'));
  return (path, name) => {
    if (name !== undefined && names.has(name)) return true;
    if (paths.size === 0) return false;
    if (paths.has(path)) return true;
    if (!wildcards) return false;
    return [...paths].some((rule) => rule.includes('[*]') && matchesWildcard(rule, path));
  };
}

function matchesWildcard(rule: string, path: string): boolean {
  const parts = rule.split('[*]');
  let at = 0;
  for (const [i, part] of parts.entries()) {
    if (!path.startsWith(part, at)) return false;
    at += part.length;
    if (i === parts.length - 1) return at === path.length;
    const index = /^\[\d+\]/.exec(path.slice(at, at + 20));
    if (!index) return false;
    at += index[0].length;
  }
  return false;
}

export interface SameTextOptions {
  ignoreKeyOrder: boolean;
  numericValue: boolean;
  ignored: IsIgnored | undefined;
}

/** A function that gives the same text for values that count as equal. */
export function sameTextOf(options: SameTextOptions) {
  const known = new WeakMap<JsonAstNode, string>();
  return function textOf(node: JsonAstNode, path: string): string {
    if (node.kind === 'string') return JSON.stringify(node.value);
    if (node.kind === 'number')
      return options.numericValue ? canonicalNumericKey(node.raw) : node.raw;
    if (node.kind === 'boolean' || node.kind === 'null') return node.raw;
    const before = known.get(node);
    if (before !== undefined) return before;
    let text: string;
    if (node.kind === 'array')
      text = `[${node.items.map((item, i) => textOf(item, childPath(path, i))).join(',')}]`;
    else {
      const members: string[] = [];
      for (const m of node.members) {
        const at = childPath(path, m.key);
        if (!options.ignored?.(at, m.key))
          members.push(`${JSON.stringify(m.key)}:${textOf(m.value, at)}`);
      }
      if (options.ignoreKeyOrder) members.sort();
      text = `{${members.join(',')}}`;
    }
    known.set(node, text);
    return text;
  };
}

/** The value of the field that identifies a list item, if it has one. */
function identity(
  item: JsonAstNode,
  field: string,
  textOf: (n: JsonAstNode, path: string) => string,
) {
  if (item.kind !== 'object') return undefined;
  const found = item.members.find((m) => m.key === field)?.value;
  if (!found || found.kind === 'object' || found.kind === 'array' || found.kind === 'null')
    return undefined;
  return textOf(found, '');
}

/**
 * Pairs of positions in two lists, in the order of the left one. An item that is only on the right
 * comes after the paired item it follows there. `undefined`: no partner.
 */
export function pairItems(
  left: readonly JsonAstNode[],
  right: readonly JsonAstNode[],
  path: string,
  mode: DiffListMode,
  field: string,
  textOf: (node: JsonAstNode, path: string) => string,
): [number | undefined, number | undefined][] {
  if (mode === 'position')
    return Array.from({ length: Math.max(left.length, right.length) }, (_, i) => [
      i < left.length ? i : undefined,
      i < right.length ? i : undefined,
    ]);

  const keyOf = (item: JsonAstNode, i: number) =>
    mode === 'field' ? identity(item, field, textOf) : textOf(item, childPath(path, i));
  /** Items that wait for a partner by position, because nothing else identifies them. */
  const canPairByPosition = (item: JsonAstNode, key: string | undefined) =>
    mode === 'field' ? key === undefined : item.kind === 'object' || item.kind === 'array';

  const waiting = new Map<string, number[]>();
  const rightKeys = right.map(keyOf);
  rightKeys.forEach((key, i) => {
    if (key === undefined) return;
    const same = waiting.get(key);
    if (same) same.push(i);
    else waiting.set(key, [i]);
  });
  for (const same of waiting.values()) same.reverse();

  const partner: (number | undefined)[] = [];
  const taken = new Set<number>();
  const rest: number[] = [];
  left.forEach((item, i) => {
    const key = keyOf(item, i);
    const match = key === undefined ? undefined : waiting.get(key)?.pop();
    partner.push(match);
    if (match !== undefined) taken.add(match);
    else if (canPairByPosition(item, key)) rest.push(i);
  });
  const restRight = right.flatMap((item, i) =>
    !taken.has(i) && canPairByPosition(item, rightKeys[i]) ? [i] : [],
  );
  rest.forEach((l, n) => {
    const r = restRight[n];
    if (r === undefined) return;
    partner[l] = r;
    taken.add(r);
  });

  const onlyRightAfter = new Map<number, number[]>();
  let anchor = -1;
  right.forEach((_, i) => {
    if (taken.has(i)) anchor = i;
    else {
      const after = onlyRightAfter.get(anchor);
      if (after) after.push(i);
      else onlyRightAfter.set(anchor, [i]);
    }
  });
  const pairs: [number | undefined, number | undefined][] = [];
  const addOnlyRight = (after: number) => {
    for (const i of onlyRightAfter.get(after) ?? []) pairs.push([undefined, i]);
  };
  addOnlyRight(-1);
  partner.forEach((r, l) => {
    pairs.push([l, r]);
    if (r !== undefined) addOnlyRight(r);
  });
  return pairs;
}
