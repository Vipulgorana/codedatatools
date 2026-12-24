import { expect, it } from 'vitest';
import { engine } from './index';

const run = (input: string, options?: Parameters<typeof engine>[1]) =>
  engine(input, options, { progress: () => undefined });

it('reads standard cron unless Quartz is chosen', () => {
  expect(run('0 9 * * 1').output).toContain('Mon');
  expect(run('0 0 9 ? * 1').diagnostics[0]?.code).toBe('CRON_UNSUPPORTED_DIALECT');
  expect(run('0 0 9 ? * 1', { dialect: 'quartz' }).output).toContain('Sunday');
  expect(run('0 9 * * 1', { dialect: 'quartz' }).diagnostics[0]?.code).toBe(
    'CRON_INVALID_FIELD_COUNT',
  );
});

it('reads the examples on the page', () => {
  const example = '{"expression":"0 0 18 ? * 6L","dialect":"quartz","timeZone":"UTC","count":4}';
  expect(run(example).output?.split('\n')).toHaveLength(6);
  expect(run(example).output).toContain('last Friday');
});
