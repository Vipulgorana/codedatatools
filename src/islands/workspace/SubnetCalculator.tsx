import { calculateSubnet, SPLITS, type SubnetData } from '../../engines/subnet';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

export function SubnetCalculator({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Calculate',
    processIcon: 'lan',
    resultHeading: 'Network details',
    downloadName: 'subnet.json',
    fields: [
      {
        type: 'text',
        id: 'value',
        label: 'Address and prefix',
        default: '192.168.1.10/24',
        placeholder: 'e.g. 10.0.0.0/22 or 2001:db8::/48',
        monospace: true,
      },
      {
        type: 'select',
        id: 'split',
        label: 'Divide into',
        default: '0',
        choices: [
          { value: '0', label: 'Do not divide' },
          ...SPLITS.map((n) => ({ value: String(n), label: `${n} networks` })),
        ],
      },
    ],
    convert: (vals) => {
      const res = calculateSubnet(String(vals['value'] ?? ''), {
        split: String(vals['split'] ?? '0'),
      });
      if (!res.ok) return { ok: false, message: res.diagnostics[0]?.message ?? 'Invalid address.' };
      const data = res.data as SubnetData;
      return {
        ok: true,
        info: data.notes.join(' '),
        rows: data.rows.map((row) => ({ ...row, monospace: row.id !== 'type' })),
        listTitle: `Divided into ${data.parts.length} networks`,
        listItems: data.parts,
        copyList: true,
        jsonPayload: {
          version: data.version,
          details: Object.fromEntries(data.rows.map((row) => [row.label, row.value])),
          ...(data.parts.length ? { networks: data.parts } : {}),
        },
      };
    },
  };

  return <FormConvertWorkspace config={config} />;
}
