import { convertRoman } from '../../engines/roman-numerals';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

export function RomanNumeralConverter({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Convert',
    processIcon: 'swap_horiz',
    resultHeading: 'Result',
    downloadName: 'roman-numeral.json',
    fields: [
      {
        type: 'text',
        id: 'value',
        label: 'Number or Roman numeral',
        default: '1994',
        placeholder: '1994 or MCMXCIV',
        monospace: true,
        presets: [
          { label: 'This year', value: () => String(new Date().getFullYear()) },
          { label: 'XLIX', value: 'XLIX' },
        ],
      },
    ],
    convert: (values) => {
      const result = convertRoman(String(values['value'] ?? ''));
      if (!result.ok) return { ok: false, message: result.message };
      const { number, roman, parts } = result.data;
      return {
        ok: true,
        rows: [
          { id: 'roman', label: 'Roman numeral', value: roman, monospace: true },
          { id: 'number', label: 'Number', value: String(number), monospace: true },
        ],
        listTitle: 'How it is put together',
        listItems: parts.map((p) => `${p.roman} = ${p.value}`),
        ...(result.note && { info: result.note, infoTone: 'warning' as const }),
        jsonPayload: result.data,
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
