/**
 * Runs the official JSON Schema Test Suite (tests/fixtures/json-schema-suite/README.md) through the
 * public function. The fixtures are read as syntax trees, so numbers keep the text of the suite.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseJsonAst, serializeCompactJson, type JsonAstNode } from '../json-shared/ast';
import { validateJsonSchema, type Draft } from './index';
import { propertiesOf } from './schema';

const SUITES: Record<string, Draft> = {
  draft4: 'draft-04',
  draft6: 'draft-06',
  draft7: 'draft-07',
  'draft2019-09': '2019-09',
  'draft2020-12': '2020-12',
};

/** Whole files about features that the tool does not have, as its page says. */
const UNSUPPORTED_FILES = new Set([
  'refRemote', // other files are never downloaded
  'vocabulary', // needs a custom meta-schema from another file
  'optional/format-assertion', // the same
  'optional/format/idn-hostname', // reported as a format that is not checked
  'optional/content', // contentEncoding and contentMediaType are descriptions only
]);

/** Cases in other files that need a document from outside the schema. The tool must say so. */
const NEEDS_OTHER_FILE = /is the schema of JSON Schema itself|other files are not downloaded/;
/** How many there are, so that no other case can end up here unnoticed. */
const NOT_LOADED: Record<string, number> = {
  draft4: 4,
  draft6: 4,
  draft7: 6,
  'draft2019-09': 7,
  'draft2020-12': 18,
};

const get = (node: JsonAstNode | undefined, key: string | number): JsonAstNode => {
  const child =
    node?.kind === 'object'
      ? propertiesOf(node).get(String(key))?.value
      : node?.kind === 'array'
        ? node.items[Number(key)]
        : undefined;
  if (!child) throw new Error(`Missing ${key} in the suite.`);
  return child;
};
const items = (node: JsonAstNode) => (node.kind === 'array' ? node.items : []);
const text = (node: JsonAstNode) => (node.kind === 'string' ? node.value : '');

describe.each(Object.entries(SUITES))('official test suite, %s', (name, draft) => {
  const parsed = parseJsonAst(
    readFileSync(`tests/fixtures/json-schema-suite/${name}.json`, 'utf8'),
  );
  if (!parsed.ok || parsed.root.kind !== 'object') throw new Error('Unreadable suite.');
  const files = parsed.root.members.filter((m) => !UNSUPPORTED_FILES.has(m.key));

  let notLoaded = 0;

  it.each(files.map((m) => [m.key, m.value] as const))('%s', (file, groups) => {
    const wrong: string[] = [];
    for (const group of items(groups)) {
      const schema = serializeCompactJson(get(group, 'schema'));
      for (const test of items(get(group, 'tests'))) {
        const outcome = validateJsonSchema(schema, serializeCompactJson(get(test, 'data')), {
          draft,
          // Only the files in optional/format expect `format` to be checked.
          formats: file.startsWith('optional/format/'),
        });
        const label = `${text(get(group, 'description'))} / ${text(get(test, 'description'))}`;
        if (!outcome.ok) {
          const [problem] = outcome.problems;
          if (problem?.code === 'SCHEMA_REF_UNRESOLVED' && NEEDS_OTHER_FILE.test(problem.message))
            notLoaded++;
          else wrong.push(`${label}: ${problem?.code} ${problem?.message}`);
          continue;
        }
        const expected = get(test, 'valid');
        if (outcome.report.valid !== (expected.kind === 'boolean' && expected.value))
          wrong.push(`${label}: got ${outcome.report.valid}`);
        else if (outcome.report.valid !== (outcome.report.errors.length === 0))
          wrong.push(`${label}: the error list contradicts the result`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('leaves out only the known cases that need another file', () => {
    expect(notLoaded).toBe(NOT_LOADED[name]);
  });
});
