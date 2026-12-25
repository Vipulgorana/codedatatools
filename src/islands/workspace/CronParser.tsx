import { parseCronExpression, type CronParseData } from '../../engines/cron-parse';
import {
  parseQuartzExpression,
  quartzToStandard,
  standardToQuartz,
} from '../../engines/cron-quartz';
import { CronBuilder } from './CronBuilder';
import {
  FormConvertWorkspace,
  type FormConvertConfig,
  type FormValues,
} from './FormConvertWorkspace';

const isQuartz = (values: FormValues) => values['dialect'] === 'quartz';

export function CronParser({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Explain cron',
    processIcon: 'schedule',
    resultHeading: 'What the expression means',
    downloadName: 'cron-schedule.json',
    selectionField: 'expression',
    fields: [
      {
        type: 'text',
        id: 'expression',
        label: (values) =>
          isQuartz(values)
            ? 'Quartz expression with 6 or 7 fields'
            : 'Cron expression or a shortcut such as @daily',
        default: '*/15 9-17 * * 1-5',
        placeholder: 'minute hour day-of-month month day-of-week',
        monospace: true,
      },
      {
        type: 'select',
        id: 'dialect',
        label: 'Syntax',
        default: 'standard',
        choices: [
          { value: 'standard', label: 'Standard cron (5 fields)' },
          { value: 'quartz', label: 'Quartz (6 or 7 fields)' },
        ],
        // Keeps the schedule where the other syntax can express it.
        onChoose: (values) => {
          const typed = String(values['expression'] ?? '');
          const same = isQuartz(values) ? standardToQuartz(typed) : quartzToStandard(typed);
          return same === null ? {} : { expression: same };
        },
      },
      {
        type: 'zone',
        id: 'timeZone',
        label: 'Time zone',
        default: 'UTC',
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
    extra: (vals, set) =>
      isQuartz(vals) ? null : (
        <CronBuilder
          expression={String(vals['expression'] ?? '')}
          onChange={(expression) => set({ expression })}
        />
      ),
    convert: (vals) => {
      const expr = String(vals['expression'] ?? '');
      const timeZone = String(vals['timeZone'] ?? 'UTC');
      const count = Number(vals['count'] ?? 5);
      const quartz = isQuartz(vals);
      const res = (quartz ? parseQuartzExpression : parseCronExpression)(expr, { timeZone, count });
      if (!res.ok) {
        return { ok: false, message: res.diagnostics[0]?.message ?? 'Invalid cron expression.' };
      }
      const d = res.data as CronParseData;
      const other = quartz ? quartzToStandard(expr) : standardToQuartz(expr);
      return {
        ok: true,
        ...(d.note ? { info: d.note } : {}),
        rows: [
          { id: 'description', label: 'In words', value: d.description },
          {
            id: 'normalized',
            label: 'Expression',
            value: d.normalized,
            monospace: true,
          },
          ...(other === null
            ? []
            : [
                {
                  id: 'other',
                  label: quartz ? 'Same in standard cron' : 'Same in Quartz',
                  value: other,
                  monospace: true,
                },
              ]),
          ...d.fields.map((f) => ({
            id: f.id,
            label: f.label,
            value:
              f.values.length === 0
                ? f.raw
                : f.wildcard
                  ? 'every'
                  : f.values.length > 12
                    ? `${f.values.slice(0, 12).join(', ')}, …`
                    : f.values.join(', '),
            monospace: true,
          })),
        ],
        listTitle: `Next runs (${d.timeZone})`,
        listItems: d.nextRuns,
        jsonPayload: d,
      };
    },
  };

  return <FormConvertWorkspace config={config} />;
}
