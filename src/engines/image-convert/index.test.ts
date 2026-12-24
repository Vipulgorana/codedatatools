import { expect, it } from 'vitest';
import { conversionNotes, engine } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

it('says what a conversion loses', () => {
  expect(conversionNotes('png', 'jpeg')).toEqual([
    'Transparent parts get the background color.',
    'JPEG leaves out fine detail to save space.',
  ]);
  expect(conversionNotes('gif', 'webp')[0]).toContain('animation');
  expect(conversionNotes('ico', 'png')[0]).toContain('icon sizes');
  expect(conversionNotes('jpeg', 'png')).toEqual(['No further loss of quality.']);
  expect(conversionNotes('bmp', 'jpeg')).toHaveLength(1);
});

it('refuses formats it does not know', () => {
  expect(run('from=webp to=png').output).toMatch(/^WebP to PNG:\n/);
  for (const input of ['from=heic to=png', 'from=png to=avif', 'from=constructor to=png', ''])
    expect(run(input).diagnostics[0]?.code).toBe('CONVERT_UNKNOWN_FORMAT');
});
