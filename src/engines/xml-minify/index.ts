import type { EngineContext, EngineResult } from '../../workspace/contracts';
import { XML_ERROR_CODES, XML_MAX_OUTPUT_BYTES } from '../xml-shared/parser';
import { serializeXml } from '../xml-shared/serialize';

export interface XmlMinifyOptions {
  removeComments?: boolean;
}

export const XML_MINIFIER_ERROR_CODES = [...XML_ERROR_CODES, 'OUTPUT_TOO_LARGE'] as const;
export const XML_MINIFIER_WARNING_CODES = ['INPUT_BOM_STRIPPED'] as const;

/** Strips non-significant inter-element whitespace while conservatively preserving mixed content and `xml:space="preserve"`. */
export function engine(
  input: string,
  options?: XmlMinifyOptions,
  ctx?: EngineContext,
): EngineResult {
  return serializeXml(
    input,
    {
      mode: 'minify',
      removeComments: Boolean(options?.removeComments),
      maxOutputBytes: XML_MAX_OUTPUT_BYTES,
    },
    ctx,
  );
}
