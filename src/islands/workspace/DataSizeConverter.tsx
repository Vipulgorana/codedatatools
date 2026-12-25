import { engine, UNITS, type DataSizeData } from '../../engines/data-size';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

export function DataSizeConverter({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Convert',
    processIcon: 'swap_horiz',
    resultHeading: 'The same size in other units',
    downloadName: 'size.json',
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
        type: 'number',
        id: 'speed',
        label: 'Connection speed (Mbit/s)',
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
        jsonPayload: { sizes: Object.fromEntries(rows.map((r) => [r.id, r.value])), time },
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
