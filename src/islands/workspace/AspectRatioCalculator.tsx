import { engine, type RatioData } from '../../engines/aspect-ratio';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

export function AspectRatioCalculator({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Calculate',
    processIcon: 'photo_size_select_large',
    resultHeading: 'Ratio and size',
    downloadName: 'aspect-ratio.json',
    fields: [
      { type: 'text', id: 'width', label: 'Width', default: '1920' },
      { type: 'text', id: 'height', label: 'Height', default: '1080' },
      {
        type: 'select',
        id: 'side',
        label: 'Set the new',
        default: 'width',
        choices: [
          { value: 'width', label: 'Width' },
          { value: 'height', label: 'Height' },
        ],
      },
      { type: 'text', id: 'size', label: 'New width or height', default: '1280' },
    ],
    convert: (values) => {
      const size = String(values['size']).trim();
      const result = engine(
        `${String(values['width']).trim()}x${String(values['height']).trim()}${size ? ` ${values['side']} ${size}` : ''}`,
        undefined,
        { progress: () => undefined },
      );
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Check the values.' };
      const data = result.data as RatioData;
      return {
        ok: true,
        rows: data.rows,
        jsonPayload: Object.fromEntries(data.rows.map((row) => [row.label, row.value])),
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
