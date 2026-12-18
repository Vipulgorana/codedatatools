import type { EngineContext, EngineResult } from '../../workspace/contracts';
import { XML_ERROR_CODES, XML_MAX_OUTPUT_BYTES } from '../xml-shared/parser';
import { serializeXml } from '../xml-shared/serialize';

export type XmlIndentChoice = '2' | '4' | 'tab';

export interface XmlFormatOptions {
  indent?: XmlIndentChoice;
}

export const XML_FORMATTER_ERROR_CODES = [...XML_ERROR_CODES, 'OUTPUT_TOO_LARGE'] as const;
export const XML_FORMATTER_WARNING_CODES = ['INPUT_BOM_STRIPPED'] as const;

const INDENT_UNITS: Record<XmlIndentChoice, string> = {
  '2': '  ',
  '4': '    ',
  tab: '\t',
};

/** Pretty-prints well-formed XML while preserving declarations, CDATA, mixed content, and `xml:space="preserve"`. */
export function engine(
  input: string,
  options?: XmlFormatOptions,
  ctx?: EngineContext,
): EngineResult {
  const choice = options?.indent;
  const indentUnit =
    choice === '4' || choice === 'tab' || choice === '2' ? INDENT_UNITS[choice] : INDENT_UNITS['2'];
  return serializeXml(
    input,
    { mode: 'format', indentUnit, maxOutputBytes: XML_MAX_OUTPUT_BYTES },
    ctx,
  );
}
