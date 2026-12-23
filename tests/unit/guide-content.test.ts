/** Statements in the guides that an engine can check. Each quoted text must still be in the guide. */
import { getEntry } from 'astro:content';
import { describe, expect, it } from 'vitest';
import { parseCronExpression, type CronParseData } from '../../src/engines/cron-parse';

async function guide(id: string) {
  const body = (await getEntry('guides', id))?.body;
  if (!body) throw new Error(`missing guide ${id}`);
  return body;
}

describe('read-cron-expressions', () => {
  const NOW = Date.UTC(2026, 0, 1); // a Thursday
  const parse = (expression: string, count = 25) =>
    parseCronExpression(expression, { timeZone: 'UTC', nowMs: NOW, count }).data as CronParseData;
  const times = (d: CronParseData) => d.nextRuns.map((r) => /\d\d:\d\d/.exec(r)?.[0]);

  it('gives the values listed for the hour field', async () => {
    const body = await guide('read-cron-expressions');
    for (const [field, hours] of [
      ['8,20', [8, 20]],
      ['*/6', [0, 6, 12, 18]],
      ['8-18/2', [8, 10, 12, 14, 16, 18]],
    ] as const) {
      expect(body).toMatch(new RegExp(`^\\| \`${field.replace(/[*]/g, '\\*')}\` +\\|`, 'm'));
      expect(parse(`0 ${field} * * *`).fields[1]?.values).toEqual(hours);
    }
  });

  it('runs the quoted lines when the guide says they run', async () => {
    const body = await guide('read-cron-expressions');
    for (const e of ['30 6 * * 1', '* 8 * * *', '*/15 9-17 * * *', '0 9 13 * 5', '0 22 1-7 * *'])
      expect(body).toContain(`\`${e}\``);

    expect(parse('30 6 * * 1').nextRuns.every((r) => r.includes('Mon'))).toBe(true);
    expect(times(parse('* 8 * * *', 3))).toEqual(['08:00', '08:01', '08:02']);
    expect(parse('* 8 * * *').fields[0]?.values).toHaveLength(60);
    const day = parse('*/15 9-17 * * *');
    expect(day.fields[1]?.values.at(-1)).toBe(17);
    expect(day.fields[0]?.values.at(-1)).toBe(45);
    expect(parse('*/7 * * * *').fields[0]?.values.at(-1)).toBe(56);
    const either = parse('0 9 13 * 5').nextRuns;
    expect(either.some((r) => r.includes('Fri') && !r.includes('-13'))).toBe(true);
    expect(either.some((r) => !r.includes('Fri') && r.includes('-13'))).toBe(true);
    expect(parse('0 22 1-7 * *', 8).nextRuns.map((r) => /-(\d\d),? /.exec(r)?.[1])).toEqual([
      '01',
      '02',
      '03',
      '04',
      '05',
      '06',
      '07',
      '01',
    ]);
  });
});

describe('base64-is-not-encryption', () => {
  it.each([
    ['ZGItcGFzc3dvcmQtNDI=', 'db-password-42'],
    ['cmVwb3J0czpXaW50ZXItMjAyNg==', 'reports:Winter-2026'],
    ['eyJzdWIiOiI0MiIsInJvbGUiOiJhZG1pbiJ9', '{"sub":"42","role":"admin"}'],
  ])('%s decodes to the text in the guide', async (encoded, text) => {
    const body = await guide('base64-is-not-encryption');
    expect(body).toContain(encoded);
    expect(body).toContain(text);
    expect(Buffer.from(encoded, 'base64').toString('utf8')).toBe(text);
  });
});
