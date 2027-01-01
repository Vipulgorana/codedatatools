/** The legal, About and Contact pages quote real behaviour. These tests fail when it changes. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { engine as csvToJson } from '../../src/engines/csv-to-json';
import { engine as jsonFormat } from '../../src/engines/json-format';
import { engine as jsonToCsv } from '../../src/engines/json-to-csv';
import {
  REPAIR_DISPLAY_CHANGE_LIMIT,
  engine as jsonRepair,
  repairJsonDetailed,
} from '../../src/engines/json-repair';
import { engine as jwtDecode } from '../../src/engines/jwt-decode';
import { engine as xmlFormat } from '../../src/engines/xml-format';
import { yamlToJson } from '../../src/engines/yaml-to-json';
import { FAVORITES_LIMIT, RECENT_LIMIT, recordVisit, toggleFavorite } from '../../src/lib/prefs';
import { CONSENT_DAYS, writeConsent } from '../../src/lib/consent';
import { NO_ANALYTICS_TOOL_IDS } from '../../src/analytics/config';
import { writePref } from '../../src/lib/theme';
import { registry } from '../../src/registry';
import { getPublishedTools } from '../../src/registry/queries';

const page = (id: string) => readFileSync(`src/content/pages/${id}.md`, 'utf8');
const ctx = { progress: () => undefined };

/** Input and output of a tool's row in the Terms table, without the code marks. */
function example(tool: string): { input: string; output: string } {
  const row = page('terms')
    .split('\n')
    .find((line) => line.startsWith(`| [${tool}]`));
  const cells = row?.split(' | ').map((cell) => cell.replace(/^`|`$/g, ''));
  if (!cells?.[1] || !cells[2]) throw new Error(`no example for ${tool}`);
  return { input: cells[1], output: cells[2] };
}
/** The Terms show line breaks as spaces. */
const oneLine = (output: string | undefined) => output?.trim().replace(/\s+/g, ' ');

describe('Terms: tool examples', () => {
  it('YAML to JSON gives the documented output, and quoting keeps the zero', () => {
    const { input, output } = example('YAML to JSON');
    const res = yamlToJson(input);
    expect(oneLine(res.ok ? res.output : '')).toBe(output);
    const quoted = yamlToJson('zip: "02134"');
    expect(quoted.ok && quoted.output).toContain('"zip": "02134"');
  });

  it('JSON to CSV gives the documented output; a missing field is empty too', () => {
    const { input, output } = example('JSON to CSV');
    const res = jsonToCsv(input, undefined, ctx);
    expect(oneLine(res.output)).toBe(output);
    const missing = jsonToCsv('[{"a":null,"b":"","c":1},{"c":2}]', undefined, ctx);
    expect(missing.output?.trim().split(/\r?\n/)).toEqual(['a,b,c', ',,1', ',,2']);
  });

  it('JSON Repair gives the documented output and reports both corrections', () => {
    const { input, output } = example('JSON Repair');
    const res = repairJsonDetailed(input, { format: '2' }, ctx);
    expect(oneLine(res.ok ? res.output : '')).toBe(output);
    expect(res.diagnostics.filter((d) => d.code === 'REPAIR_CHANGE')).toHaveLength(2);
  });

  it('JSON Repair lists as many corrections as the Terms say, and reports the total', () => {
    const limit = Number(/lists the first (\d+) individually/.exec(page('terms'))?.[1]);
    expect(limit).toBe(REPAIR_DISPLAY_CHANGE_LIMIT);
    const repair = (n: number) =>
      jsonRepair(`[${Array(n).fill("'x'").join(',')}]`, undefined, ctx).diagnostics;
    expect(repair(limit).map((d) => d.code)).not.toContain('REPAIR_CHANGE_LIMIT');
    const over = repair(limit + 1);
    expect(over.filter((d) => d.code === 'REPAIR_CHANGE')).toHaveLength(limit);
    expect(over.find((d) => d.code === 'REPAIR_CHANGE_LIMIT')?.message).toContain(`${limit + 1}`);
  });

  it('JWT Decoder shows the claims of a forged token with the signature notice', () => {
    const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const res = jwtDecode(
      `${part({ alg: 'HS256' })}.${part({ sub: 'admin' })}.Zm9yZ2Vk`,
      undefined,
      ctx,
    );
    expect(res.output).toContain('"sub": "admin"');
    expect(res.diagnostics.map((d) => d.code)).toContain('JWT_SIGNATURE_NOT_VERIFIED');
  });
});

describe('Privacy: quoted values', () => {
  it('shows stored preferences in their real format, with the real limits', () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    };
    writePref(storage, 'dark');
    recordVisit(storage, 'json-diff', 1766400000000);
    toggleFavorite(storage, 'json-diff');
    writeConsent(storage, false, 1766400000000);
    expect(data.size).toBe(4);
    const rows = page('privacy').split('\n');
    for (const [key, value] of data) {
      const row = rows.find((line) => line.startsWith(`| \`${key}\` |`));
      expect(row, key).toContain(`| \`${value}\` |`);
    }
    expect(page('privacy')).toContain(`Up to ${FAVORITES_LIMIT} tools`);
    expect(page('privacy')).toContain(`last ${RECENT_LIMIT} tools`);
    writePref(storage, 'light');
    expect(data.has('cdt:theme'), 'choosing Light removes the key').toBe(false);
  });

  it('states the analytics rules that the code follows (ADR-066)', () => {
    const text = page('privacy');
    expect(text).toContain(`both for ${CONSENT_DAYS} days`);
    expect(text).toContain(`we ask again after ${CONSENT_DAYS} days`);
    const names = NO_ANALYTICS_TOOL_IDS.map((id) => registry.tools.find((t) => t.id === id)?.name);
    const list = `${names.slice(0, -1).join(', ')} or ${names.at(-1)}`;
    expect(text).toContain(`Analytics never runs on ${list}.`);
  });

  it('quotes directives that the served header contains', () => {
    const quoted = /^Content-Security-Policy: (.+)$/m.exec(page('privacy'))?.[1]?.split('; ') ?? [];
    expect(quoted.length).toBeGreaterThan(0);
    const served = /Content-Security-Policy: (.+)/.exec(readFileSync('public/_headers', 'utf8'));
    for (const directive of quoted) expect(served?.[1]?.split('; ')).toContain(directive);
  });
});

describe('Privacy and Terms: shared facts', () => {
  it('give the same effective date and contact addresses', () => {
    const facts = ['privacy', 'terms'].map((id) => {
      const text = page(id);
      return {
        date: /^dateModified: (.+)$/m.exec(text)?.[1],
        addresses: [...new Set(text.match(/[\w.]+@[\w.]+\.com/g))].sort(),
      };
    });
    expect(facts[0]?.date).toBeTruthy();
    expect(facts[0]).toEqual(facts[1]);
    expect(facts[0]?.addresses).toEqual([
      'security@codedatatools.com',
      'support@codedatatools.com',
    ]);
    const securityTxt = readFileSync('src/pages/.well-known/security.txt.ts', 'utf8');
    expect(securityTxt).toContain('security@codedatatools.com');
  });
});

describe('About: tool behaviour', () => {
  it('JSON Formatter keeps large numbers and duplicate keys, and warns about the keys', () => {
    const res = jsonFormat('{"a":12345678901234567890,"a":2}', undefined, ctx);
    expect(oneLine(res.output)).toBe('{ "a": 12345678901234567890, "a": 2 }');
    expect(res.diagnostics.map((d) => d.code)).toEqual(['JSON_DUPLICATE_KEY']);
  });

  it('YAML to JSON keeps the last duplicate and warns about it and about .nan', () => {
    const res = yamlToJson('a: 1\na: 2\nb: .nan');
    expect(oneLine(res.ok ? res.output : '')).toBe('{ "a": 2, "b": null }');
    expect(res.diagnostics.map((d) => [d.severity, d.code])).toEqual([
      ['warning', 'YAML_DUPLICATE_KEY'],
      ['warning', 'YAML_NON_FINITE_NUMBER'],
    ]);
  });

  it('JSON, YAML, XML and CSV syntax errors have a line and column', () => {
    const errors = [
      jsonFormat('{"a":1,\n "b": }', undefined, ctx),
      yamlToJson('a: 1\nb: [1'),
      xmlFormat('<a>\n<b></a>', undefined, ctx),
      csvToJson('a,b\n"x,1', undefined, ctx),
    ].map((res) => res.diagnostics.find((d) => d.severity === 'error'));
    for (const error of errors) {
      expect(error?.line).toBe(2);
      expect(error?.column).toBeGreaterThan(0);
    }
  });

  it('every tool page has limits, an error reference and technical references', () => {
    for (const tool of getPublishedTools(registry)) {
      const text = readFileSync(`src/content/tools/${tool.id}.md`, 'utf8');
      expect(text, tool.id).toMatch(/^#{2,3} Limits and /m);
      expect(text, tool.id).toMatch(/^errorReference:\n +- code:/m);
      expect(tool.references.length, tool.id).toBeGreaterThan(0);
    }
  });
});

describe('About and Contact: shared facts', () => {
  it('Contact gives the addresses of the Privacy Policy', () => {
    const addresses = (id: string) => [...new Set(page(id).match(/[\w.]+@[\w.]+\.com/g))].sort();
    expect(addresses('contact')).toEqual(addresses('privacy'));
  });

  it('the bug report link opens an email with questions and the warning about private data', () => {
    const link = /href: (mailto:\S+subject=Bug\S+)/.exec(page('contact'))?.[1] ?? '';
    const body = new URL(link).searchParams.get('body') ?? '';
    for (const question of ['Tool:', 'Browser and version:', 'What you expected:'])
      expect(body.split('\r\n')).toContain(question);
    expect(body).toContain('Please leave out passwords, tokens and customer data.');
  });
});

describe('All four pages', () => {
  // Founder, 2026-12-23: brand only, like comparable tool sites (docs/legal/README.md).
  it('name no person or country as the operator, and claim no company', () => {
    const layout = readFileSync('src/components/content/LegalPage.astro', 'utf8');
    for (const text of [layout, ...['about', 'contact', 'privacy', 'terms'].map(page)])
      expect(text).not.toMatch(/\bVipul\b|\bIndia\b/i);
    for (const id of ['about', 'privacy', 'terms'])
      expect(page(id), id).toContain('an independent project, not a registered company');
  });
});
