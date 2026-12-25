import { engine, type CaesarData } from '../../engines/caesar';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

export function CaesarCipher({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Convert',
    processIcon: 'key',
    resultHeading: 'Result',
    downloadName: 'caesar.json',
    fields: [
      { type: 'text', id: 'text', label: 'Text', default: 'Hello, World!', multiline: true },
      { type: 'number', id: 'shift', label: 'Shift (13 is ROT13)', default: 13, min: 0, max: 25 },
      {
        type: 'select',
        id: 'direction',
        label: 'Direction',
        default: 'encode',
        choices: [
          { value: 'encode', label: 'Encrypt' },
          { value: 'decode', label: 'Decrypt' },
        ],
      },
    ],
    convert: (values) => {
      const result = engine(
        String(values['text']),
        { shift: Number(values['shift']), decode: values['direction'] === 'decode' },
        { progress: () => undefined },
      );
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Check the values.' };
      const { text, all } = result.data as CaesarData;
      return {
        ok: true,
        rows: [{ id: 'result', label: 'Result', value: text, monospace: true }],
        listTitle: 'Every shift, to decrypt a text whose shift you do not know',
        listItems: all.map((a) => `${a.shift}: ${a.text}`),
        jsonPayload: { text },
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
