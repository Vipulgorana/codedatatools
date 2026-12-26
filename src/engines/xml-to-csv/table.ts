/** The repeating records of an XML document, as objects that the CSV writer takes. */
import type { Diagnostic, EngineContext, EngineResult } from '../../workspace/contracts';
import { engine as toJson } from '../xml-to-json';

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
const isObject = (value: Json): value is { [key: string]: Json } =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export type XmlTable =
  | { ok: true; rows: { [key: string]: Json }[]; element: string; diagnostics: Diagnostic[] }
  | { ok: false; result: EngineResult };

export function readXmlTable(input: string, ctx: EngineContext): XmlTable {
  const parsed = toJson(input, { indent: 'compact' }, ctx);
  if (!parsed.ok) return { ok: false, result: parsed };
  const document = JSON.parse(parsed.output ?? 'null') as Json;

  // The longest list of one element is the table. Lists inside its rows stay in their cells.
  let best: { name: string; list: Json[] } | undefined;
  const queue: [string, Json][] = isObject(document) ? Object.entries(document) : [];
  const [root] = queue;
  for (let i = 0; i < queue.length; i++) {
    const [name, value] = queue[i] as [string, Json];
    if (Array.isArray(value)) {
      if (!best || value.length > best.list.length) best = { name, list: value };
    } else if (isObject(value)) queue.push(...Object.entries(value));
  }
  // One record only: the children of the root, or the root itself.
  if (!best) {
    const [name, value] = root ?? ['row', null];
    const children = isObject(value)
      ? Object.entries(value).filter(([key, child]) => !key.startsWith('@') && isObject(child))
      : [];
    const [only] = children;
    best =
      only && children.length === 1 ? { name: only[0], list: [only[1]] } : { name, list: [value] };
  }
  const rows = best.list.map((item) => (isObject(item) ? item : { [best.name]: item }));
  return { ok: true, rows, element: best.name, diagnostics: parsed.diagnostics };
}

export const tableNote = (input: string, element: string, rows: number): Diagnostic => ({
  severity: 'info',
  code: 'XML_TABLE_ELEMENT',
  message: `Each <${element.slice(0, 60)}> element is one row: ${rows.toLocaleString('en-US')} ${rows === 1 ? 'row' : 'rows'}.`,
  line: 1,
  column: 1,
  offset: Math.max(0, input.indexOf(`<${element}`)),
});
