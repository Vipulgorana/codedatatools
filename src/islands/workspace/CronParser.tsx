import { parseCronExpression, type CronParseData } from '../../engines/cron-parse';
import { CronBuilder } from './CronBuilder';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

const COMMON_TIMEZONES = [
  { value: 'UTC', label: 'UTC' },
  { value: 'local', label: 'Browser local timezone' },
  { value: 'America/New_York', label: 'America/New_York' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles' },
  { value: 'Europe/London', label: 'Europe/London' },
  { value: 'Europe/Berlin', label: 'Europe/Berlin' },
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo' },
  { value: 'Australia/Sydney', label: 'Australia/Sydney' },
] as const;

export function CronParser({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Explain Cron',
    processIcon: 'schedule',
    resultHeading: 'Schedule description & field breakdown',
    downloadName: 'cron-schedule.json',
    fields: [
      {
        type: 'text',
        id: 'expression',
        label: '5-field POSIX cron expression or @shortcut',
        default: '*/15 9-17 * * 1-5',
        placeholder: 'minute hour day-of-month month day-of-week',
        monospace: true,
      },
      {
        type: 'select',
        id: 'timeZone',
        label: 'Timezone',
        default: 'UTC',
        choices: COMMON_TIMEZONES,
      },
      {
        type: 'number',
        id: 'count',
        label: 'Next runs',
        default: 5,
        min: 1,
        max: 25,
      },
    ],
    extra: (vals, set) => (
      <CronBuilder
        expression={String(vals['expression'] ?? '')}
        onChange={(expression) => set({ expression })}
      />
    ),
    convert: (vals) => {
      const expr = String(vals['expression'] ?? '');
      const timeZone = String(vals['timeZone'] ?? 'UTC');
      const count = Number(vals['count'] ?? 5);
      const res = parseCronExpression(expr, { timeZone, count });
      if (!res.ok) {
        return { ok: false, message: res.diagnostics[0]?.message ?? 'Invalid cron expression.' };
      }
      const d = res.data as CronParseData;
      return {
        ok: true,
        ...(d.note ? { info: d.note } : {}),
        rows: [
          { id: 'description', label: 'Human summary', value: d.description },
          {
            id: 'normalized',
            label: '5-field POSIX form',
            value: d.normalized,
            monospace: true,
          },
          ...d.fields.map((f) => ({
            id: f.id,
            label: f.label,
            value: `${f.raw} -> [${f.values.slice(0, 12).join(', ')}${f.values.length > 12 ? ', …' : ''}] (${f.values.length} values)`,
            monospace: true,
          })),
        ],
        listTitle: `Next ${d.nextRuns.length} scheduled run(s) (${d.timeZone})`,
        listItems: d.nextRuns,
        jsonPayload: d,
      };
    },
  };

  return <FormConvertWorkspace config={config} />;
}
