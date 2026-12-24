import { describe, expect, it } from 'vitest';
import { baseName, describePages, parsePages, plural, readSettings } from './index';

describe('page lists', () => {
  it.each([
    ['1-3, 5', [1, 2, 3, 5]],
    ['8-', [8, 9, 10]],
    ['-2', [1, 2]],
    ['5-3', [5, 4, 3]],
    ['2 2;4', [2, 2, 4]],
    ['1 – 3', [1, 2, 3]],
    [' 10 ', [10]],
    ['', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]],
  ])('reads %j', (text, pages) => {
    expect(parsePages(text, 10)).toEqual({ ok: true, pages });
  });

  it.each(['0', '11', '1-11', 'abc', '1-2-3', '-', '1,,x', '99999999'])('refuses %j', (text) => {
    expect(parsePages(text, 10)).toMatchObject({ ok: false });
  });

  it('says what is wrong', () => {
    expect(parsePages('4-12', 10)).toEqual({
      ok: false,
      message: 'There is no page 12. The PDF has 10 pages.',
    });
    expect(parsePages('two', 1)).toEqual({
      ok: false,
      message: '“two” is not a page or a range such as 2-5.',
    });
  });

  it('writes a list back in its shortest form', () => {
    expect(describePages([1, 2, 3, 7, 9, 10])).toBe('1-3, 7, 9-10');
    expect(describePages([3, 2])).toBe('3, 2');
    expect(describePages([])).toBe('');
    for (const text of ['1-3, 7', '4', '2, 1, 5-10']) {
      const list = parsePages(text, 10);
      expect(list.ok && describePages(list.pages)).toBe(text);
    }
  });

  it('has small helpers for names and counts', () => {
    expect(baseName('Report.PDF')).toBe('Report');
    expect(baseName('.pdf')).toBe('document');
    expect(plural(1, 'page')).toBe('1 page');
    expect(plural(1200, 'page')).toBe('1,200 pages');
    expect(readSettings('a = 1\nname=x = y\nnothing')).toEqual({ a: '1', name: 'x = y' });
  });
});
