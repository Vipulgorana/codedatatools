import { readFileSync } from 'node:fs';
import sax from 'sax';
import { describe, expect, it } from 'vitest';
import { engine, XML_VALIDATOR_ERROR_CODES, XML_VALIDATOR_WARNING_CODES } from './index';

const ctx = { progress: () => undefined };

function saxValidates(xml: string): boolean {
  try {
    const parser = sax.parser(true, { trim: false, normalize: false, xmlns: true });
    parser.write(xml).close();
    return true;
  } catch {
    return false;
  }
}

describe('xml-validate', () => {
  it('validates XML 1.0 + Namespaces cleanly and distinguishes well-formedness from schema checks', () => {
    const valid =
      '\uFEFF<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:x="urn:x" x:id="1"><g/><?pi ok?></svg>';
    const res = engine(valid, undefined, ctx);
    expect(res.ok).toBe(true);
    expect(res.output).toContain('not checked against a DTD or XSD schema');
    expect(res.diagnostics[0]?.code).toBe('INPUT_BOM_STRIPPED');
    expect(saxValidates(valid.slice(1))).toBe(true);
  });

  it('catches well-formedness, namespace, DTD/XXE, entity, and surrogate errors with 1-based line/col', () => {
    const oracleAgreedInvalid: [string, string][] = [
      ['<a attr=unquoted/>', 'XML_INVALID_ATTRIBUTE'],
      ['<a><!-- bad -- comment --></a>', 'XML_INVALID_COMMENT'],
      ['<a><b></a></b>', 'XML_TAG_MISMATCH'],
    ];

    const strictXml10Only: [string, string][] = [
      ['   ', 'XML_EMPTY_INPUT'],
      [' <!DOCTYPE foo><foo/>', 'XML_DTD_UNSUPPORTED'],
      ['<!DOCTYPE lolz [<!ENTITY a "123">]><lolz>&a;</lolz>', 'XML_DTD_UNSUPPORTED'],
      ['\n<?xml version="1.0"?><a/>', 'XML_INVALID_DECLARATION'],
      ['<ns:a><b/></ns:a>', 'XML_UNBOUND_NAMESPACE'],
      ['<a x="1" x="2"/>', 'XML_DUPLICATE_ATTRIBUTE'],
      ['<a xmlns:p="urn:same" xmlns:q="urn:same" p:x="1" q:x="2"/>', 'XML_DUPLICATE_ATTRIBUTE'],
      ['<a attr="a<b"/>', 'XML_INVALID_ATTRIBUTE'],
      ['<a><![CDATA[unclosed</a>', 'XML_UNCLOSED_CDATA'],
      ['<a>bad ]]> text</a>', 'XML_INVALID_CDATA_END'],
      ['<a><b>', 'XML_UNCLOSED_TAG'],
      ['<a/><b/>', 'XML_MULTIPLE_ROOTS'],
      ['<a>&custom;</a>', 'XML_UNKNOWN_ENTITY'],
      ['<a>&#0;</a>', 'XML_INVALID_ENTITY_REF'],
      ['<a>\u0007</a>', 'XML_INVALID_CHARACTER'],
      ['<a>\uD800</a>', 'INPUT_INVALID_UNICODE'],
    ];

    for (const [sample, expectedCode] of oracleAgreedInvalid) {
      const res = engine(sample, undefined, ctx);
      expect(res.ok, expectedCode).toBe(false);
      expect(res.diagnostics[0]?.code).toBe(expectedCode);
      expect(res.diagnostics[0]?.line).toBeGreaterThanOrEqual(1);
      expect(res.diagnostics[0]?.column).toBeGreaterThanOrEqual(1);
      expect(saxValidates(sample), expectedCode).toBe(false);
    }

    for (const [sample, expectedCode] of strictXml10Only) {
      const res = engine(sample, undefined, ctx);
      expect(res.ok, expectedCode).toBe(false);
      expect(res.diagnostics[0]?.code).toBe(expectedCode);
      expect(res.diagnostics[0]?.line).toBeGreaterThanOrEqual(1);
      expect(res.diagnostics[0]?.column).toBeGreaterThanOrEqual(1);
    }
  });

  it('keeps documented error and warning codes aligned with xml-validator.md', () => {
    const md = readFileSync('src/content/tools/xml-validator.md', 'utf8');
    for (const code of [...XML_VALIDATOR_ERROR_CODES, ...XML_VALIDATOR_WARNING_CODES]) {
      expect(md).toContain(`code: ${code}`);
    }
  });
});
