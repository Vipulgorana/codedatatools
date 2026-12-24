/** Cron Expression Parser: standard cron or Quartz, as the user chose. The syntax is never guessed. */
import type { Engine } from '../../workspace/contracts';
import { parseDocConfigInput } from '../random-shared';
import { parseCronExpression, type CronOptions } from '../cron-parse';
import { parseQuartzExpression } from '../cron-quartz';

export interface CronToolOptions extends CronOptions {
  dialect?: 'standard' | 'quartz';
}

export const engine: Engine<CronToolOptions | undefined> = (input, options, ctx) => {
  if (!options && (input.startsWith('{') || input.includes('expression='))) {
    const cfg = parseDocConfigInput(input);
    return engine(
      cfg['expression'] ?? input,
      {
        dialect: cfg['dialect'] === 'quartz' ? 'quartz' : 'standard',
        ...(cfg['timeZone'] ? { timeZone: cfg['timeZone'] } : {}),
        ...(cfg['count'] ? { count: Number(cfg['count']) } : {}),
      },
      ctx,
    );
  }
  return options?.dialect === 'quartz'
    ? parseQuartzExpression(input, options)
    : parseCronExpression(input, options ?? {}, ctx);
};
