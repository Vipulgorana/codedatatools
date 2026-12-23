import {
  baseName,
  BIT_WIDTHS,
  convertNumber,
  MAX_BASE,
  MIN_BASE,
  type NumberBaseData,
} from '../../engines/number-base';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

const COMMON = [2, 8, 10, 16];
const OTHER_BASES = Array.from({ length: MAX_BASE - MIN_BASE + 1 }, (_, i) => i + MIN_BASE)
  .filter((base) => !COMMON.includes(base))
  .map((base) => ({ value: String(base), label: baseName(base) }));

export function NumberBaseConverter({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Convert Number',
    processIcon: 'swap_horiz',
    resultHeading: 'The same number in each base',
    downloadName: 'number-bases.json',
    fields: [
      {
        type: 'text',
        id: 'value',
        label: 'Number',
        default: '255',
        placeholder: 'e.g. 255, 0xFF, 0b1010 or -42',
        monospace: true,
      },
      {
        type: 'select',
        id: 'from',
        label: 'Input base',
        default: 'auto',
        choices: [
          { value: 'auto', label: 'Auto (0x, 0b, 0o, A–F, else decimal)' },
          ...COMMON.map((base) => ({ value: String(base), label: `${baseName(base)} (${base})` })),
          ...OTHER_BASES,
        ],
      },
      {
        type: 'select',
        id: 'to',
        label: 'Also show',
        default: '36',
        choices: OTHER_BASES,
      },
      {
        type: 'select',
        id: 'bits',
        label: 'Fixed width',
        default: '0',
        choices: [
          { value: '0', label: 'Off' },
          ...BIT_WIDTHS.map((bits) => ({ value: String(bits), label: `${bits} bits` })),
        ],
      },
      {
        type: 'select',
        id: 'group',
        label: 'Digit groups',
        default: 'off',
        choices: [
          { value: 'off', label: 'No spaces' },
          { value: 'on', label: 'Separate with spaces' },
        ],
      },
    ],
    convert: (vals) => {
      const res = convertNumber(String(vals['value'] ?? ''), {
        from: String(vals['from'] ?? 'auto'),
        to: String(vals['to'] ?? '36'),
        bits: String(vals['bits'] ?? '0'),
        group: vals['group'] === 'on',
      });
      if (!res.ok) return { ok: false, message: res.diagnostics[0]?.message ?? 'Invalid number.' };
      const data = res.data as NumberBaseData;
      return {
        ok: true,
        info: data.notes.join(' '),
        rows: data.rows.map((row) => ({ ...row, monospace: true })),
        // Strings, because a JSON number would lose digits in most programs.
        jsonPayload: {
          inputBase: data.inputBase,
          values: Object.fromEntries(data.rows.map((row) => [row.label, row.value])),
        },
      };
    },
  };

  return <FormConvertWorkspace config={config} />;
}
