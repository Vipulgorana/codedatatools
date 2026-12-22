/** The Privacy Policy and Terms quote real behaviour. These tests fail when it changes. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { engine as jsonToCsv } from '../../src/engines/json-to-csv';
import { repairJsonDetailed } from '../../src/engines/json-repair';
import { yamlToJson } from '../../src/engines/yaml-to-json';
import { recordVisit, toggleFavorite, writeDirectoryView } from '../../src/lib/prefs';

const page = (id: string) => readFileSync(`src/content/pages/${id}.md`, 'utf8');
const ctx = { progress: () => undefined };

describe('Terms: "Where results can surprise you"', () => {
  it('YAML to JSON drops the leading zero of an unquoted number', () => {
    const res = yamlToJson('zip: 02134');
    expect(page('terms')).toContain('`zip: 02134` | `"zip": 2134`');
    expect(res.ok && res.output).toContain('"zip": 2134');
    const quoted = yamlToJson('zip: "02134"');
    expect(quoted.ok && quoted.output).toContain('"zip": "02134"');
  });

  it('JSON to CSV writes null and an empty string the same way', () => {
    const res = jsonToCsv('[{"a":null,"b":"","c":1}]', undefined, ctx);
    expect(res.ok && res.output?.trim().split(/\r?\n/)[1]).toBe(',,1');
  });

  it('JSON Repair turns True into true and reports it', () => {
    const res = repairJsonDetailed('{active: True}', { format: '2' }, ctx);
    expect(page('terms')).toContain('`{active: True}` | `"active": true`');
    expect(res.ok && res.output).toContain('"active": true');
    expect(res.diagnostics.length).toBeGreaterThan(0);
  });
});

describe('Privacy: quoted values', () => {
  it('shows stored preferences in their real format', () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    };
    recordVisit(storage, 'json-diff', 1766400000000);
    toggleFavorite(storage, 'json-diff');
    writeDirectoryView(storage, 'list');
    expect(data.size).toBe(3);
    for (const [key, value] of data)
      expect(page('privacy')).toContain(`| \`${key}\` | \`${value}\``);
  });

  it('quotes directives that the served header contains', () => {
    const quoted = /^Content-Security-Policy: (.+)$/m.exec(page('privacy'))?.[1]?.split('; ') ?? [];
    expect(quoted.length).toBeGreaterThan(0);
    const served = /Content-Security-Policy: (.+)/.exec(readFileSync('public/_headers', 'utf8'));
    for (const directive of quoted) expect(served?.[1]?.split('; ')).toContain(directive);
  });
});
