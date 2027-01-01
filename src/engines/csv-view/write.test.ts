import { describe, expect, it } from 'vitest';
import { writeRows } from './write';

describe('writeRows', () => {
  it('quotes commas, quotes and line breaks', () => {
    expect(
      writeRows([
        ['a', 'b,c'],
        ['say "hi"', 'one\ntwo'],
      ]),
    ).toBe('a,"b,c"\n"say ""hi""","one\ntwo"');
  });
  it('keeps a spreadsheet from running a cell, and leaves numbers alone', () => {
    expect(writeRows([['=1+1', '-5', '+44', '@x', '007']])).toBe("'=1+1,-5,+44,'@x,007");
  });
});
