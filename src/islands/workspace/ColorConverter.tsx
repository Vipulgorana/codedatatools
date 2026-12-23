import { convertColor, type ColorData } from '../../engines/color';
import {
  FormConvertWorkspace,
  type FormConvertConfig,
  type FormValues,
} from './FormConvertWorkspace';

const DEFAULTS = { color: '#0f766e', background: '#ffffff' };

const read = (values: FormValues) =>
  convertColor(String(values['color'] ?? ''), {
    background: String(values['background'] ?? ''),
    syntax: String(values['syntax'] ?? 'commas'),
  });

function Picker(props: { label: string; value: string; onPick: (hex: string) => void }) {
  return (
    <label className="inline-flex items-center gap-sm text-label-md text-on-surface-secondary">
      <input
        type="color"
        className="h-control-md w-16 cursor-pointer rounded-base border border-border-input bg-surface p-xs"
        value={props.value}
        onChange={(e) => props.onPick(e.target.value)}
      />
      {props.label}
    </label>
  );
}

/** Color fields and a text sample. An invalid color keeps the fields usable and hides the sample. */
function ColorPreview({ values, set }: { values: FormValues; set: (patch: FormValues) => void }) {
  const result = read(values);
  const data = result.ok ? (result.data as ColorData) : null;
  const hex = data?.hex ?? DEFAULTS.color;
  const background = data?.backgroundHex ?? DEFAULTS.background;
  return (
    <div className="flex flex-wrap items-center gap-md">
      <Picker
        label="Pick color"
        value={hex.slice(0, 7)}
        // The picker has no alpha, so the one that was typed stays.
        onPick={(picked) => set({ color: picked + hex.slice(7) })}
      />
      <Picker
        label="Pick background"
        value={background}
        onPick={(picked) => set({ background: picked })}
      />
      {data && (
        <div
          className="flex min-h-16 min-w-[min(100%,16rem)] flex-1 flex-wrap items-center gap-md rounded-base border border-border-input px-md py-sm"
          style={{ backgroundColor: background }}
          data-color-preview
        >
          <span
            className="size-12 shrink-0 rounded-base"
            style={{ backgroundColor: hex }}
            aria-hidden="true"
          />
          {/* A sample of the visitor's own colors; its contrast is what the tool reports. */}
          <span className="text-body-md" style={{ color: hex }} aria-hidden="true">
            Text in this color
          </span>
        </div>
      )}
    </div>
  );
}

export function ColorConverter({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Convert Color',
    processIcon: 'colorize',
    resultHeading: 'The same color in each format',
    downloadName: 'color.json',
    fields: [
      {
        type: 'text',
        id: 'color',
        label: 'Color',
        default: DEFAULTS.color,
        placeholder: 'e.g. #0f766e, rgb(15 118 110 / 50%) or teal',
        monospace: true,
      },
      {
        type: 'select',
        id: 'syntax',
        label: 'RGB and HSL notation',
        default: 'commas',
        choices: [
          { value: 'commas', label: 'Commas: rgba(0, 0, 0, 0.5)' },
          { value: 'spaces', label: 'Spaces: rgb(0 0 0 / 0.5)' },
        ],
      },
      {
        type: 'text',
        id: 'background',
        label: 'Background for the contrast ratio',
        default: DEFAULTS.background,
        placeholder: 'e.g. #ffffff',
        monospace: true,
      },
    ],
    extra: (values, set) => <ColorPreview values={values} set={set} />,
    convert: (values) => {
      const result = read(values);
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Invalid color.' };
      const data = result.data as ColorData;
      return {
        ok: true,
        info: data.notes.join(' '),
        rows: data.rows.map((row) => ({ ...row, monospace: row.id !== 'wcag' })),
        jsonPayload: Object.fromEntries(data.rows.map((row) => [row.id, row.value])),
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
