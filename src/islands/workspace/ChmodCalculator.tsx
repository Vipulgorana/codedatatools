import {
  CLASSES,
  describeMode,
  engine,
  parseMode,
  RIGHTS,
  SPECIALS,
  toOctal,
  type ChmodData,
} from '../../engines/chmod';
import {
  FormConvertWorkspace,
  type FormConvertConfig,
  type FormValues,
} from './FormConvertWorkspace';

const read = (values: FormValues): number => {
  try {
    return parseMode(String(values['mode'] ?? ''));
  } catch {
    return 0;
  }
};

/** One checkbox per permission. A mode that cannot be read shows as an empty grid. */
function Permissions({ values, set }: { values: FormValues; set: (patch: FormValues) => void }) {
  const mode = read(values);
  const box = (label: string, bit: number) => (
    <label className="inline-flex min-h-control cursor-pointer items-center gap-sm text-body-sm">
      <input
        type="checkbox"
        className="size-4 accent-primary"
        checked={(mode & bit) !== 0}
        onChange={() => set({ mode: toOctal(mode ^ bit) })}
      />
      {label}
    </label>
  );
  return (
    <div className="grid grid-cols-1 gap-md sm:grid-cols-2 lg:grid-cols-4">
      {CLASSES.map(({ id, label, shift }) => (
        <fieldset key={id} className="rounded-base border border-border bg-surface px-md pb-xs">
          <legend className="px-xs text-label-md text-on-surface-secondary">{label}</legend>
          <div className="flex flex-wrap gap-x-md">
            {RIGHTS.map((right) => (
              <span key={right.id}>{box(right.label, right.bit << shift)}</span>
            ))}
          </div>
        </fieldset>
      ))}
      <fieldset className="rounded-base border border-border bg-surface px-md pb-xs">
        <legend className="px-xs text-label-md text-on-surface-secondary">Special</legend>
        <div className="flex flex-wrap gap-x-md">
          {SPECIALS.map(({ id, label, bit }) => (
            <span key={id}>{box(label, bit)}</span>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

export function ChmodCalculator({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Calculate',
    processIcon: 'admin_panel_settings',
    resultHeading: 'Permissions',
    downloadName: 'permissions.json',
    fields: [
      {
        type: 'text',
        id: 'mode',
        label: 'Mode',
        default: '755',
        placeholder: 'e.g. 644, rw-r--r-- or u=rw,go=r',
        monospace: true,
        presets: ['644', '755', '600', '700'].map((value) => ({ label: value, value })),
      },
    ],
    extra: (values, set) => <Permissions values={values} set={set} />,
    convert: (values) => {
      const result = engine(String(values['mode'] ?? ''), undefined, { progress: () => undefined });
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Invalid mode.' };
      const { mode } = result.data as ChmodData;
      const { rows, notes } = describeMode(mode);
      const words = new Set<string>(CLASSES.map((c) => c.id));
      return {
        ok: true,
        info: notes.join(' '),
        rows: rows.map((row) => ({ ...row, monospace: !words.has(row.id) })),
        jsonPayload: Object.fromEntries(rows.map((row) => [row.id, row.value])),
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
