import type { Engine, EngineContext, EngineResult } from '../../workspace/contracts';
import { parseYamlDocuments } from '../yaml-shared/parser';
import {
  formatYamlDocuments,
  verifyYamlAliasSafety,
  type YamlFormatOptions,
} from '../yaml-shared/serialize';

export type { YamlFormatOptions };

export function formatYaml(
  input: string,
  options: YamlFormatOptions = {},
  ctx?: EngineContext,
): EngineResult {
  if (input.trim().length === 0) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'YAML_EMPTY_INPUT',
          message: 'There is nothing here except spaces or line breaks.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const parsed = parseYamlDocuments(input, ctx);
  if (!parsed.ok) return parsed;

  const aliasErr = verifyYamlAliasSafety(parsed.documents);
  if (aliasErr) {
    return { ok: false, diagnostics: [aliasErr] };
  }

  const output = formatYamlDocuments(parsed.documents, options);
  return {
    ok: true,
    output,
    diagnostics: parsed.diagnostics,
  };
}

export const engine: Engine<YamlFormatOptions | undefined> = (input, options, ctx) =>
  formatYaml(input, options ?? {}, ctx);
