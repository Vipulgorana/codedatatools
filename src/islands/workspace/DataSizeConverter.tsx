import { engine, UNITS, type DataSizeData } from '../../engines/data-size';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

export function DataSizeConverter({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    resultHeading: 'The same size in other units',
    fields: [
      {
        type: 'text',
        id: 'value',
        label: 'Size',
        default: '1',
        placeholder: '700 or 4.7 GB',
        monospace: true,
      },
      {
        type: 'select',
        id: 'unit',
        label: 'Unit',
        default: 'TB',
        choices: UNITS.map((u) => ({ value: u.id, label: `${u.name} (${u.id})` })),
      },
      {
        type: 'select',
        id: 'target',
        label: 'Convert to',
        default: 'GiB',
        choices: UNITS.map((u) => ({
          value: u.id,
          label: `${u.name} (${u.id})${u.id === 'GiB' ? ', as Windows shows it' : ''}`,
        })),
      },
      {
        type: 'number',
        id: 'speed',
        label: 'Your internet speed (Mbit/s)',
        default: 100,
        min: 1,
        max: 100_000,
      },
    ],
    convert: (values) => {
      const speed = Number(values['speed']);
      if (!(speed > 0)) return { ok: false, message: 'Enter a speed above 0.' };
      const result = engine(
        String(values['value'] ?? ''),
        { unit: String(values['unit']), speed },
        { progress: () => undefined },
      );
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Enter a size.' };
      const { rows, time } = result.data as DataSizeData;
      const target = rows.find((row) => row.id === values['target']) ?? rows[0];
      return {
        ok: true,
        rows: [
          ...rows.map((row) => ({ ...row, monospace: true })),
          {
            id: 'time',
            label: `Download time at ${speed.toLocaleString('en-US')} Mbit/s`,
            value: time,
          },
        ],
        hero: {
          ...(target && { row: target.id }),
          sentence: `${String(values['value'])} ${String(values['unit'])} is this many ${String(values['target'])}.`,
        },
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
