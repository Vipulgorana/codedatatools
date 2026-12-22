import * as yamlOracle from 'yaml';
import { describe, expect, it } from 'vitest';
import { YAML_HARD_BYTES } from '../yaml-shared/parser';
import { formatYaml } from './index';

describe('YAML Formatter', () => {
  it('formats YAML cleanly with 2 or 4 spaces while preserving comments, anchors/aliases, and multi-document streams', () => {
    const input = [
      '# Top header',
      '---',
      'defaults: &def',
      '  timeout: 30',
      '  yes_literal: yes',
      'service:',
      '  config: *def # reuse defaults',
      '  items: [alpha, beta]',
      '---',
      'second: true',
    ].join('\n');

    const res2 = formatYaml(input, { indent: '2', preserveComments: true });
    expect(res2.ok).toBe(true);
    if (!res2.ok) return;
    expect(res2.output).toContain('# Top header');
    expect(res2.output).toContain('&def');
    expect(res2.output).toContain('*def # reuse defaults');
    expect(res2.output).toContain('---');
    expect(res2.output).toContain('second: true');
    // Independent oracle verification with yaml@2.9.1 Core schema
    const docs = yamlOracle.parseAllDocuments(res2.output ?? '', { schema: 'core' });
    expect(docs).toHaveLength(2);
    expect(docs.every((d) => d.errors.length === 0)).toBe(true);
    const first = docs[0]?.toJSON() as {
      service: { config: { timeout: number } };
      defaults: { yes_literal: unknown };
    };
    expect(first.service.config.timeout).toBe(30);
    // Core schema keeps YAML 1.1 "yes" as string
    expect(first.defaults.yes_literal).toBe('yes');

    const res4 = formatYaml(input, { indent: '4', preserveComments: false });
    expect(res4.ok).toBe(true);
    if (res4.ok) {
      expect(res4.output).not.toContain('# Top header');
      expect(res4.output).toContain('\n    timeout: 30\n');
    }
  });

  it('is idempotent and keeps literal block scalars and quotes intact', () => {
    const sample = "note: '123'\nscript: |\n  echo hi\n  echo bye\n";
    const r1 = formatYaml(sample);
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    const r2 = formatYaml(r1.output ?? '');
    expect(r2).toEqual(r1);
    const parsed = yamlOracle.parse(r1.output ?? '', { schema: 'core' }) as {
      note: unknown;
      script: string;
    };
    expect(parsed.note).toBe('123');
    expect(parsed.script).toContain('echo hi\necho bye');
  });

  it('bounds alias-expansion bombs, rejects tabs/custom tags with line/col, and enforces 2 MiB cap', () => {
    const bombLines = ['a0: &a0 ["lol"]'];
    for (let i = 1; i <= 9; i++) {
      bombLines.push(
        `a${i}: &a${i} [*a${i - 1}, *a${i - 1}, *a${i - 1}, *a${i - 1}, *a${i - 1}, *a${i - 1}, *a${i - 1}, *a${i - 1}, *a${i - 1}]`,
      );
    }
    const bombRes = formatYaml(bombLines.join('\n'));
    expect(bombRes.ok).toBe(false);
    if (!bombRes.ok) {
      expect(bombRes.diagnostics[0]?.code).toBe('YAML_ALIAS_LIMIT_EXCEEDED');
    }

    const tabErr = formatYaml('root:\n\tbad: 1');
    expect(tabErr.ok).toBe(false);
    if (!tabErr.ok) {
      expect(tabErr.diagnostics[0]?.code).toBe('YAML_TAB_INDENT');
      expect(tabErr.diagnostics[0]?.line).toBe(2);
    }

    const tagErr = formatYaml('bad: !!js/function "function(){}"');
    expect(tagErr.ok).toBe(false);
    if (!tagErr.ok) expect(tagErr.diagnostics[0]?.code).toBe('YAML_UNSUPPORTED_TAG');

    const big = formatYaml(`key: ${'a'.repeat(YAML_HARD_BYTES)}`);
    expect(big.ok).toBe(false);
    if (!big.ok) expect(big.diagnostics[0]?.code).toBe('INPUT_TOO_LARGE');
  });
});
