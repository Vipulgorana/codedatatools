import { engine, type DateData } from '../../engines/date-calculator';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

function today(): string {
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

export function DateCalculator({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Calculate',
    processIcon: 'calendar_today',
    resultHeading: 'Result',
    downloadName: 'dates.json',
    fields: [
      {
        type: 'select',
        id: 'mode',
        label: 'Calculate',
        default: 'between',
        choices: [
          { value: 'between', label: 'Days between two dates' },
          { value: '+', label: 'Add to a date' },
          { value: '-', label: 'Subtract from a date' },
        ],
      },
      { type: 'date', id: 'start', label: 'Start date', default: today() },
      { type: 'date', id: 'end', label: 'End date (for days between)', default: today() },
      { type: 'text', id: 'amount', label: 'Amount (to add or subtract)', default: '30 days' },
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
        jsonPayload: Object.fromEntries(data.rows.map((row) => [row.label, row.value])),
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
