import { engine, type RandomNumberData } from '../../engines/random-number';
import { buttonClass } from '../../components/ui/variants';
import { Choices, inputClass } from './answer-parts';
import {
  FormConvertWorkspace,
  type FormConvertConfig,
  type FormValues,
} from './FormConvertWorkspace';

const QUICK = [
  ['Die, 1 to 6', '1', '6'],
  ['Coin, 1 or 2', '1', '2'],
  ['1 to 10', '1', '10'],
  ['1 to 100', '1', '100'],
] as const;

function Fields({ values, set }: { values: FormValues; set: (patch: FormValues) => void }) {
  const field = (id: string, label: string) => (
    <label className="flex min-w-0 flex-1 flex-col gap-xs text-label-md text-on-surface-secondary">
      {label}
      <input
        inputMode="numeric"
        className={`${inputClass} font-mono`}
        value={String(values[id])}
        onChange={(e) => set({ [id]: e.target.value })}
      />
    </label>
  );
  return (
    <>
      <div className="flex gap-xs">
        {field('from', 'From')}
        {field('to', 'To')}
      </div>
      <div className="flex flex-wrap items-end gap-xs">
        <Choices
          label="How many numbers?"
          value={String(values['count'])}
          choices={[1, 2, 5, 10].map((n) => ({ value: String(n), label: String(n) }))}
          onChoose={(count) => set({ count: Number(count) })}
        />
        <input
          type="number"
          min={1}
          max={1000}
          aria-label="Another number of numbers"
          className={`${inputClass} min-h-control w-20 font-mono`}
          value={Number(values['count'])}
          onChange={(e) => set({ count: Math.max(1, Number.parseInt(e.target.value, 10) || 1) })}
        />
      </div>
      <div className="flex flex-wrap gap-xs">
        {QUICK.map(([label, from, to]) => (
          <button
            key={label}
            type="button"
            className={buttonClass('secondary', 'sm')}
            onClick={() => set({ from, to })}
          >
            {label}
          </button>
        ))}
      </div>
      <label className="flex min-h-control items-center gap-sm text-body-sm text-on-surface">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={values['repeat'] === 'no'}
          onChange={(e) => set({ repeat: e.target.checked ? 'no' : 'yes' })}
        />
        No number twice
      </label>
    </>
  );
}

export function RandomNumberGenerator({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    resultHeading: 'Your numbers',
    process: { label: 'Pick again', icon: 'casino' },
    fields: [
      { type: 'text', id: 'from', label: 'From', default: '1' },
      { type: 'text', id: 'to', label: 'To', default: '100' },
      { type: 'number', id: 'count', label: 'How many', default: 1, min: 1, max: 1000 },
      {
        type: 'select',
        id: 'repeat',
        label: 'Repeats',
        default: 'yes',
        choices: [
          { value: 'yes', label: 'Numbers may repeat' },
          { value: 'no', label: 'No repeats' },
        ],
      },
    ],
    form: (values, set) => <Fields values={values} set={set} />,
    convert: (values) => {
      const result = engine(
        `${String(values['from']).trim()} to ${String(values['to']).trim()}`,
        { count: Number(values['count']), unique: values['repeat'] === 'no' },
        { progress: () => undefined },
      );
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Check the values.' };
      const { numbers } = result.data as RandomNumberData;
      return {
        ok: true,
        rows: [
          {
            id: 'numbers',
            label: numbers.length === 1 ? 'Number' : 'Numbers',
            value: numbers.join(', '),
            monospace: true,
          },
        ],
        hero: { sentence: `from ${String(values['from'])} to ${String(values['to'])}` },
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
