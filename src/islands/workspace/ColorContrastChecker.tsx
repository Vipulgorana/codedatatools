import { buttonClass } from '../../components/ui/variants';
import { checkContrast, type ContrastData } from '../../engines/color-contrast';
import {
  FormConvertWorkspace,
  type FormConvertConfig,
  type FormValues,
} from './FormConvertWorkspace';
import { ColorPicker } from './ColorPicker';
import { Icon } from './Icon';

const DEFAULTS = { text: '#767676', background: '#ffffff' };
const read = (values: FormValues) =>
  checkContrast(String(values['text'] ?? ''), String(values['background'] ?? ''));

function Preview({ values, set }: { values: FormValues; set: (patch: FormValues) => void }) {
  const result = read(values);
  const data = result.ok ? (result.data as ContrastData) : null;
  return (
    <div className="flex flex-col gap-md">
      <div className="flex flex-wrap items-center gap-md">
        <ColorPicker
          label="Pick text color"
          value={data?.text ?? DEFAULTS.text}
          onPick={(text) => set({ text })}
        />
        <ColorPicker
          label="Pick background"
          value={data?.background ?? DEFAULTS.background}
          onPick={(background) => set({ background })}
        />
        <button
          type="button"
          className={buttonClass('secondary', 'sm')}
          onClick={() =>
            set({ text: values['background'] ?? '', background: values['text'] ?? '' })
          }
        >
          <Icon name="swap_horiz" size={16} />
          Swap
        </button>
      </div>
      {data && (
        // The visitor's own colors. Their contrast is what the tool reports.
        <div
          className="flex flex-col gap-xs rounded-base border border-border-input px-md py-md"
          style={{ backgroundColor: data.background, color: data.text }}
          data-contrast-preview
          aria-hidden="true"
        >
          <span className="text-headline-md">Large text, 24 px</span>
          <span className="text-body-md">
            Normal text. Can you read this without effort, also on a phone in the sun?
          </span>
        </div>
      )}
      {data && data.fixes.length > 0 && (
        <div className="flex flex-wrap items-center gap-sm text-body-sm">
          <span>Closest colors that pass AA:</span>
          {data.fixes.map((fix) => (
            <button
              key={fix.change}
              type="button"
              className={buttonClass('secondary', 'sm')}
              onClick={() => set({ [fix.change]: fix.hex })}
            >
              <span
                className="size-4 rounded-sm border border-border-input"
                style={{ backgroundColor: fix.hex }}
                aria-hidden="true"
              />
              {fix.change === 'text' ? 'Text' : 'Background'} {fix.hex}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ColorContrastChecker({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Check contrast',
    processIcon: 'contrast',
    resultHeading: 'Contrast',
    downloadName: 'contrast.json',
    fields: [
      {
        type: 'text',
        id: 'text',
        label: 'Text color',
        default: DEFAULTS.text,
        placeholder: '#767676, gray or rgb(118 118 118)',
        monospace: true,
      },
      {
        type: 'text',
        id: 'background',
        label: 'Background',
        default: DEFAULTS.background,
        placeholder: '#ffffff',
        monospace: true,
      },
    ],
    extra: (values, set) => <Preview values={values} set={set} />,
    convert: (values) => {
      const result = read(values);
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Invalid color.' };
      const data = result.data as ContrastData;
      const note = result.diagnostics[0]?.message;
      return {
        ok: true,
        rows: [
          { id: 'ratio', label: 'Contrast ratio', value: `${data.ratioText}:1`, monospace: true },
          ...data.levels.map((l) => ({
            id: l.id,
            label: `${l.label} (${l.needed}:1)`,
            value: l.pass ? 'Passes' : 'Too low',
          })),
        ],
        ...(note && { info: note }),
        jsonPayload: {
          text: data.text,
          background: data.background,
          ratio: Number(data.ratioText),
          levels: Object.fromEntries(data.levels.map((l) => [l.id, l.pass])),
        },
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
