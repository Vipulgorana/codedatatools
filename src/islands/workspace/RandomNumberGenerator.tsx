import { engine, type RandomNumberData } from '../../engines/random-number';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

export function RandomNumberGenerator({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Generate',
    processIcon: 'casino',
    resultHeading: 'Your numbers',
    downloadName: 'numbers.json',
    fields: [
      { type: 'text', id: 'from', label: 'From', default: '1' },
      { type: 'text', id: 'to', label: 'To', default: '100' },
      { type: 'number', id: 'count', label: 'How many', default: 1, min: 1, max: 1000 },
      {
        type: 'select',
        id: 'repeat',
        label: 'Repeats',
        default: 'yes',
        choices: [
          { value: 'yes', label: 'Numbers may repeat' },
          { value: 'no', label: 'No repeats' },
        ],
      },
    ],
    convert: (values) => {
      const result = engine(
        `${String(values['from']).trim()} to ${String(values['to']).trim()}`,
        { count: Number(values['count']), unique: values['repeat'] === 'no' },
        { progress: () => undefined },
      );
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Check the values.' };
      const { numbers } = result.data as RandomNumberData;
      return {
        ok: true,
        rows: [
          {
            id: 'numbers',
            label: numbers.length === 1 ? 'Number' : 'Numbers',
            value: numbers.join(', '),
            monospace: true,
          },
        ],
        jsonPayload: { numbers },
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
