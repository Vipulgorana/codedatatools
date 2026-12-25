import { engine, type CalcData } from '../../engines/int-calculator';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

export function HexCalculator({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Calculate',
    processIcon: 'code',
    resultHeading: 'Result',
    downloadName: 'calculation.json',
    fields: [
      {
        type: 'text',
        id: 'expression',
        label: 'Calculation',
        default: '0xFF + 0b101',
        monospace: true,
      },
      {
        type: 'select',
        id: 'base',
        label: 'Numbers without a prefix',
        default: '10',
        choices: [
          { value: '10', label: 'Decimal' },
          { value: '16', label: 'Hexadecimal' },
          { value: '8', label: 'Octal' },
          { value: '2', label: 'Binary' },
        ],
      },
    ],
    convert: (values) => {
      const result = engine(
        String(values['expression']),
        { base: Number(values['base']) },
        { progress: () => undefined },
      );
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Check the values.' };
      const data = result.data as CalcData;
      return {
        ok: true,
        rows: data.rows.map((row) => ({ ...row, monospace: true })),
        jsonPayload: Object.fromEntries(data.rows.map((row) => [row.id, row.value])),
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
