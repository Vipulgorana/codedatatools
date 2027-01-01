import { buttonClass } from '../../components/ui/variants';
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

const WHO: Record<string, string> = {
  owner: 'You (owner)',
  group: 'Your group',
  others: 'Everybody else',
};

const COMMON = [
  ['Private file 600', '600'],
  ['Normal file 644', '644'],
  ['Program or folder 755', '755'],
  ['Private folder 700', '700'],
] as const;

/** One box per permission, in a table. A mode that cannot be read shows as an empty grid. */
function Permissions({ values, set }: { values: FormValues; set: (patch: FormValues) => void }) {
  const mode = read(values);
  const box = (label: string, bit: number) => (
    <input
      type="checkbox"
      aria-label={label}
      className="size-6 cursor-pointer accent-primary"
      checked={(mode & bit) !== 0}
      onChange={() => set({ mode: toOctal(mode ^ bit) })}
    />
  );
  return (
    <>
      <div className="text-body-sm text-on-surface">
        <div
          aria-hidden="true"
          className="grid grid-cols-[minmax(0,1fr)_repeat(3,3.5rem)] pb-xs text-label-md text-on-surface-secondary"
        >
          <span />
          {RIGHTS.map((right) => (
            <span key={right.id} className="text-center">
              {right.label}
            </span>
          ))}
        </div>
        {CLASSES.map(({ id, label, shift }) => (
          <div
            key={id}
            role="group"
            aria-label={label}
            className="grid grid-cols-[minmax(0,1fr)_repeat(3,3.5rem)] items-center border-t border-border py-xs"
          >
            <span className="font-semibold">{WHO[id] ?? label}</span>
            {RIGHTS.map((right) => (
              <span key={right.id} className="flex justify-center">
                {box(right.label, right.bit << shift)}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-xs">
        {COMMON.map(([label, value]) => (
          <button
            key={value}
            type="button"
            className={buttonClass('secondary', 'sm')}
            aria-pressed={toOctal(mode) === value}
            onClick={() => set({ mode: value })}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-md">
        {SPECIALS.map(({ id, label, bit }) => (
          <label key={id} className="inline-flex min-h-control items-center gap-sm text-body-sm">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={(mode & bit) !== 0}
              onChange={() => set({ mode: toOctal(mode ^ bit) })}
            />
            {label}
          </label>
        ))}
      </div>
    </>
  );
}

export function ChmodCalculator({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    resultHeading: 'Permissions',
    fields: [
      {
        type: 'text',
        id: 'mode',
        label: 'Mode',
        hint: 'Type a number or letters you found, such as 644 or rw-r--r--.',
        default: '755',
        placeholder: 'e.g. 644, rw-r--r-- or u=rw,go=r',
        monospace: true,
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
        hero: {
          row: 'number',
          small: rows.find((row) => row.id === 'letters')?.value,
          sentence: `Owner: ${rows.find((row) => row.id === 'owner')?.value}. Group: ${rows.find((row) => row.id === 'group')?.value}. Others: ${rows.find((row) => row.id === 'others')?.value}.`,
        },
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
