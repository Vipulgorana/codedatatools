import { engine, type FancyData } from '../../engines/fancy-text';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

export function FancyTextGenerator({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Convert',
    processIcon: 'text_fields',
    resultHeading: 'Styles',
    downloadName: 'fancy-text.json',
    fields: [
      { type: 'text', id: 'text', label: 'Your text', default: 'Hello World', multiline: true },
    ],
    convert: (values) => {
      const result = engine(String(values['text']), undefined, { progress: () => undefined });
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Check the values.' };
      const data = result.data as FancyData;
      return {
        ok: true,
        rows: data.rows,
        jsonPayload: Object.fromEntries(data.rows.map((row) => [row.label, row.value])),
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
