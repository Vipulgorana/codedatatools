import { describe, expect, it } from 'vitest';
import { engine } from './index';

const ctx = { progress: () => undefined };

describe('xml-to-csv', () => {
  it('makes one row per repeating element and quotes commas', () => {
    const r = engine(
      '<o><order id="1"><n>a</n></order><order id="2"><n>b,c</n></order></o>',
      {},
      ctx,
    );
    expect(r.output).toBe('@id,n\n1,a\n2,"b,c"');
    expect(r.diagnostics[0]?.code).toBe('XML_TABLE_ELEMENT');
  });
  it('writes a single record as one row', () => {
    expect(engine('<a><p><n>1</n></p></a>', {}, ctx).output).toBe('n\n1');
  });
  it('reports the line of broken XML', () => {
    const r = engine('<a>\n<b></a>', {}, ctx);
    expect(r.ok).toBe(false);
    expect(r.diagnostics[0]?.line).toBe(2);
  });
});
