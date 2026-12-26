import { describe, expect, it } from 'vitest';
import { engine } from './index';

const ctx = { progress: () => undefined };

describe('xlsx-to-xml', () => {
  it('names elements after the header and escapes values', () => {
    const r = engine('Name\tPlan 2027\tName\nA & B\t\t<x>', {}, ctx);
    expect(r.output).toContain('<Name>A &amp; B</Name>');
    expect(r.output).toContain('<Plan_2027/>');
    expect(r.output).toContain('<Name_2>&lt;x&gt;</Name_2>');
  });
  it('turns a header that starts with a digit into a valid name', () => {
    expect(engine('1st\nx', { rootName: 'xml data', rowName: 'r' }, ctx).output).toContain(
      '<_xml_data>\n  <r>\n    <_1st>x</_1st>',
    );
  });
});
