import type { Engine, EngineContext, EngineResult } from '../../workspace/contracts';
import { parseYamlDocuments } from '../yaml-shared/parser';
import { convertYamlDocsToJson, type YamlToJsonOptions } from '../yaml-shared/serialize';

export type { YamlToJsonOptions };

export function yamlToJson(
  input: string,
  options: YamlToJsonOptions = {},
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

  return convertYamlDocsToJson(parsed.documents, options, parsed.diagnostics);
}

export const engine: Engine<YamlToJsonOptions | undefined> = (input, options, ctx) =>
  yamlToJson(input, options ?? {}, ctx);
