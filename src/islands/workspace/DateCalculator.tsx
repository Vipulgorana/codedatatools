import { engine, type DateData } from '../../engines/date-calculator';
import { longDay, todayIso } from './answer-parts';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

export function DateCalculator({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    resultHeading: 'Result',
    fields: [
      {
        type: 'select',
        id: 'mode',
        label: 'Calculate',
        default: 'between',
        buttons: true,
        choices: [
          { value: 'between', label: 'Days between' },
          { value: '+', label: 'Add' },
          { value: '-', label: 'Subtract' },
        ],
      },
      { type: 'date', id: 'start', label: 'Start date', default: todayIso() },
      {
        type: 'date',
        id: 'end',
        label: 'End date',
        default: todayIso(),
        showWhen: (values) => values['mode'] === 'between',
      },
      {
        type: 'text',
        id: 'amount',
        label: 'Amount',
        default: '30 days',
        hint: 'Such as 90 days, or 1 year 2 months.',
        showWhen: (values) => values['mode'] !== 'between',
      },
    ],
    convert: (values) => {
      const { mode, start, end, amount } = values;
      if (!start || (mode === 'between' && !end)) return { ok: false, message: 'Enter a date.' };
      const result = engine(
        mode === 'between' ? `${start} to ${end}` : `${start} ${mode} ${amount}`,
        undefined,
        { progress: () => undefined },
      );
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Check the values.' };
      const data = result.data as DateData;
      return {
        ok: true,
        rows: data.rows,
        hero:
          mode === 'between'
            ? { sentence: `from ${longDay(String(start))} to ${longDay(String(end))}` }
            : {
                value: longDay(data.rows[0]?.value ?? ''),
                sentence: `${amount} ${mode === '+' ? 'after' : 'before'} ${longDay(String(start))}`,
              },
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
