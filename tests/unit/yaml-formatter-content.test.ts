/** Checks what /yaml-formatter tells readers against the real engine and the `yaml` package. */
import { getEntry } from 'astro:content';
import * as yamlOracle from 'yaml';
import { describe, expect, it } from 'vitest';
import { formatYaml } from '../../src/engines/yaml-format';

function data(text: string): unknown[] {
  return yamlOracle.parseAllDocuments(text, { schema: 'core' }).map((d) => {
    expect(d.errors, text).toEqual([]);
    return d.toJS() as unknown;
  });
}

async function content() {
  const entry = await getEntry('tools', 'yaml-formatter');
  if (!entry) throw new Error('missing content');
  return entry;
}

describe('YAML Formatter page content', () => {
  it('has examples whose output holds the same data and is stable', async () => {
    for (const { input, title } of (await content()).data.examples) {
      const { output = '', diagnostics } = formatYaml(input);
      expect(diagnostics, title).toEqual([]);
      expect(data(output), title).toEqual(data(input));
      expect(formatYaml(output).output, title).toBe(output);
      const comments = (s: string) => s.match(/#.*/g) ?? [];
      expect(comments(output), title).toEqual(comments(input));
    }
  });

  it('shows errors, corrections and warnings that the engine really produces', async () => {
    const blocks = [...((await content()).body ?? '').matchAll(/<pre[^>]*><code>([^<]*)</g)];
    const results = blocks.map(([, code = '']) => {
      const r = formatYaml(code);
      return r.diagnostics[0]?.code ?? (r.ok ? 'ok' : 'failed');
    });
    expect(results).toEqual([
      'YAML_BAD_INDENT',
      'ok',
      'YAML_SYNTAX_ERROR',
      'ok',
      'YAML_DUPLICATE_KEY',
    ]);
  });
});
