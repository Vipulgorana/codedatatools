import { buttonClass } from '../../components/ui/variants';
import { convertRoman } from '../../engines/roman-numerals';
import { inputClass } from './answer-parts';
import {
  FormConvertWorkspace,
  type FormConvertConfig,
  type FormValues,
} from './FormConvertWorkspace';

const SIGNS = [
  ['I', 1],
  ['V', 5],
  ['X', 10],
  ['L', 50],
  ['C', 100],
  ['D', 500],
  ['M', 1000],
] as const;

/** A field for each way round. The one that was not typed in shows the answer. */
function Fields({ values, set }: { values: FormValues; set: (patch: FormValues) => void }) {
  const value = String(values['value']);
  const result = convertRoman(value);
  const typedNumber = /^\s*\d/.test(value);
  const field = (label: string, own: boolean, other: string) => (
    <label className="flex flex-col gap-xs text-label-md text-on-surface-secondary">
      {label}
      <input
        className={`${inputClass} font-mono`}
        spellCheck={false}
        autoComplete="off"
        value={own ? value : other}
        onChange={(e) => set({ value: e.target.value })}
      />
    </label>
  );
  return (
    <>
      {field('Number', typedNumber || value === '', result.ok ? String(result.data.number) : '')}
      {field('Roman numeral', !typedNumber, result.ok ? result.data.roman : '')}
      <p className="text-body-sm text-on-surface-secondary">
        Type in either field. From 1 to 3,999.
      </p>
      <div className="flex flex-wrap gap-xs">
        {[
          ['This year', String(new Date().getFullYear())],
          ['2000', '2000'],
          ['XLIX', 'XLIX'],
        ].map(([label, preset]) => (
          <button
            key={label}
            type="button"
            className={buttonClass('secondary', 'sm')}
            onClick={() => set({ value: preset ?? '' })}
          >
            {label}
          </button>
        ))}
      </div>
    </>
  );
}

function Sum({ parts }: { parts: readonly { roman: string; value: number }[] }) {
  return (
    <div className="flex flex-col gap-md">
      <div>
        <h3 className="pb-xs text-label-md text-on-surface-secondary">How it adds up</h3>
        <ol className="flex flex-wrap items-center gap-sm">
          {parts.map((part, i) => (
            <li key={i} className="flex items-center gap-sm">
              {i > 0 && <span aria-hidden="true">+</span>}
              <span className="flex min-w-16 flex-col items-center rounded-md border border-border-strong bg-surface px-md py-xs">
                <b className="font-mono text-2xl text-on-surface">{part.roman}</b>
                <span className="text-body-sm text-on-surface-secondary">{part.value}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <p className="text-body-sm text-on-surface-secondary">
        A smaller sign before a larger one is taken away: IV is 5 minus 1. The seven signs are{' '}
        {SIGNS.map(([sign, n]) => `${sign} ${n}`).join(', ')}.
      </p>
    </div>
  );
}

export function RomanNumeralConverter({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    resultHeading: 'Result',
    fields: [{ type: 'text', id: 'value', label: 'Number or Roman numeral', default: '1994' }],
    form: (values, set) => <Fields values={values} set={set} />,
    convert: (values) => {
      const typed = String(values['value'] ?? '');
      const result = convertRoman(typed);
      if (!result.ok) return { ok: false, message: result.message };
      const { number, roman, parts } = result.data;
      const toRoman = /^\s*\d/.test(typed);
      return {
        ok: true,
        rows: [
          { id: 'roman', label: 'Roman numeral', value: roman, monospace: true },
          { id: 'number', label: 'Number', value: String(number), monospace: true },
        ],
        hero: {
          row: toRoman ? 'roman' : 'number',
          sentence: toRoman ? `is ${number}` : `is ${roman}`,
        },
        visual: <Sum parts={parts} />,
        ...(result.note && { info: result.note, infoTone: 'warning' as const }),
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
