import { engine, SEPARATORS } from '../../engines/text-repeat';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

export function TextRepeater({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Repeat',
    processIcon: 'content_copy',
    resultHeading: 'Result',
    downloadName: 'repeated.json',
    fields: [
      { type: 'text', id: 'text', label: 'Text to repeat', default: 'Hello', multiline: true },
      { type: 'number', id: 'times', label: 'Times', default: 10, min: 1, max: 100_000 },
      {
        type: 'select',
        id: 'separator',
        label: 'Between the copies',
        default: 'line',
        choices: [
          { value: 'line', label: 'New line' },
          { value: 'space', label: 'Space' },
          { value: 'comma', label: 'Comma' },
          { value: 'none', label: 'Nothing' },
        ],
      },
    ],
    convert: (values) => {
      const result = engine(
        String(values['text']),
        {
          times: Number(values['times']),
          separator: values['separator'] as keyof typeof SEPARATORS,
        },
        { progress: () => undefined },
      );
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Check the values.' };
      const text = result.output ?? '';
      return {
        ok: true,
        rows: [{ id: 'result', label: 'Repeated text', value: text }],
        jsonPayload: { text },
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
