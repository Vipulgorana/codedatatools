import type { EngineContext, EngineResult } from '../../workspace/contracts';
import { parseXmlDocument, XML_ERROR_CODES } from '../xml-shared/parser';

export const XML_VALIDATOR_ERROR_CODES = XML_ERROR_CODES;
export const XML_VALIDATOR_WARNING_CODES = ['INPUT_BOM_STRIPPED'] as const;

/** Validates XML 1.0 well-formedness and Namespaces in XML 1.0 without DTD or XSD schema evaluation. */
export function engine(input: string, _options?: unknown, ctx?: EngineContext): EngineResult {
  const parsed = parseXmlDocument(input, undefined, ctx);
  if (!parsed.ok) return parsed;
  const { document: doc, diagnostics } = parsed;
  const lines = [
    'Well-formed XML 1.0 (syntax and namespace check only; DTD/XSD schema rules are not validated).',
    `Root element: <${doc.root.name}>`,
    `Elements: ${doc.elementCount.toLocaleString('en-US')}`,
    `Attributes: ${doc.attributeCount.toLocaleString('en-US')}`,
    `Maximum element depth: ${doc.maxDepthSeen.toLocaleString('en-US')}`,
  ];
  if (doc.declaration) {
    lines.push(`XML declaration: version ${doc.declaration.version}`);
  }
  return { ok: true, output: lines.join('\n'), diagnostics };
}
