import { describe, expect, it } from 'vitest';
import { engine } from './index';

const ctx = { progress: () => undefined };

const md = (input: string) => engine(input, undefined, ctx);

describe('CSV to Markdown', () => {
  it('aligns numbers right and escapes pipes', () => {
    expect(md('name,n\na|b,1').output).toBe('| name |   n |\n| ---- | --: |\n| a\\|b |   1 |\n');
  });
  it('warns about uneven rows and empty input', () => {
    expect(md('a,b\n1,2,3').diagnostics[0]?.code).toBe('MD_UNEVEN_ROWS');
    expect(md('').diagnostics[0]?.code).toBe('CSV_NO_RECORDS');
  });
});
