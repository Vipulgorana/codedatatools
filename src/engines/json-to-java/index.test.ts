import { describe, expect, it } from 'vitest';
import { code, ORDER, sharedCases } from '../json-types/test-support';
import type { Engine } from '../../workspace/contracts';
import { engine } from './index';

describe('json-to-java', () => {
  it('writes Java records and classes that one file can hold', () => {
    const text = code(engine, ORDER);
    expect(text).toContain('@JsonProperty("class") String classValue,');
    expect(text).toContain('    public record Item(\n        String sku,\n        double price,');
    expect(text).toContain('Boolean gift');
    const bean = code(engine, { eMail: 'a', open: true }, { style: 'class', library: 'gson' });
    // JavaBeans: a second capital keeps the first letter small. Jackson looks for exactly that.
    expect(bean).toContain('public String geteMail() { return eMail; }');
    expect(bean).toContain('public void setOpen(boolean open)');
  });

  sharedCases(engine as Engine<undefined>);
});
