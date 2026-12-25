import { engine, type AgeData } from '../../engines/age-calculator';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

function today(): string {
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

export function AgeCalculator({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Calculate',
    processIcon: 'calendar_today',
    resultHeading: 'Age',
    downloadName: 'age.json',
    fields: [
      { type: 'date', id: 'born', label: 'Date of birth', default: '2000-01-01' },
      { type: 'date', id: 'on', label: 'Age on', default: today() },
    ],
    convert: (values) => {
      const result = engine(
        values['born'] && values['on'] ? `${values['born']} to ${values['on']}` : '',
        undefined,
        { progress: () => undefined },
      );
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Check the values.' };
      const data = result.data as AgeData;
      return {
        ok: true,
        rows: data.rows,
        jsonPayload: Object.fromEntries(data.rows.map((row) => [row.label, row.value])),
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
