import { DEFAULT_ROOT, engine, tidy, type PxRemData } from '../../engines/px-rem';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

export function PxToRem({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Convert',
    processIcon: 'swap_horiz',
    resultHeading: 'The same size in other units',
    downloadName: 'sizes.json',
    fields: [
      {
        type: 'text',
        id: 'value',
        label: 'Size, or several sizes',
        default: '24px',
        placeholder: '24px, 1.5rem or a list',
        monospace: true,
        multiline: true,
        presets: [
          { label: 'One size', value: '24px' },
          { label: 'A type scale', value: '12px 14px 16px 18px 20px 24px 30px 36px 48px' },
        ],
      },
      {
        type: 'number',
        id: 'root',
        label: 'Root font size (px)',
        default: DEFAULT_ROOT,
        min: 1,
        max: 200,
      },
    ],
    convert: (values) => {
      const root = Number(values['root']);
      const result = engine(
        String(values['value'] ?? ''),
        { root },
        {
          progress: () => undefined,
        },
      );
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Enter a size.' };
      const { results } = result.data as PxRemData;
      const [first] = results;
      const jsonPayload = {
        rootPx: root,
        sizes: results
          .filter((r) => !r.error)
          .map((r) => ({ input: r.input, px: `${tidy(r.px)}px`, rem: `${tidy(r.px / root)}rem` })),
      };
      if (results.length === 1 && first)
        return {
          ok: true,
          rows: first.rows.map((row) => ({ ...row, monospace: true })),
          jsonPayload,
        };
      return {
        ok: true,
        rows: [],
        table: {
          columns: ['Entered', 'Rem', 'Pixels', 'Percent', 'Points'],
          rows: results.map((r, i) => ({
            id: `size-${i}`,
            cells: r.error ? [r.input] : [r.input, ...r.rows.slice(0, 4).map((row) => row.value)],
            ...(r.error && { error: r.error }),
          })),
        },
        jsonPayload,
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
