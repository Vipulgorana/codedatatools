import { describe, expect, it } from 'vitest';
import { addMonths, isoDate, parseDate, weekday } from './index';

describe('calendar dates', () => {
  it('knows leap years and weekdays', () => {
    expect(parseDate('2000-02-29')).not.toBeNull();
    expect(parseDate('1900-02-29')).toBeNull();
    expect(weekday({ year: 2000, month: 1, day: 1 })).toBe('Saturday');
    expect(isoDate(addMonths({ year: 2024, month: 1, day: 31 }, 1))).toBe('2024-02-29');
  });
});
