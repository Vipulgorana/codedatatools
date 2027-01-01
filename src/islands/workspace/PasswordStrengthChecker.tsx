import { buttonClass } from '../../components/ui/variants';
import { engine, type StrengthData } from '../../engines/password-strength';
import { Icon } from './Icon';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

const LEVELS = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'] as const;

/** The four things most worth changing, each ticked or crossed. */
function Checks({ password }: { password: string }) {
  if (!password) return null;
  const result = engine(password, undefined, { progress: () => undefined });
  if (!result.ok) return null;
  const { problems } = result.data as StrengthData;
  const has = (part: string) => problems.some((p) => p.includes(part));
  const checks = [
    [!has('shorter than'), '12 characters or more'],
    [!has('common password'), 'No very common word'],
    [!has('year'), 'No year'],
    [!has('row of the keyboard') && !has('repeat'), 'No keyboard row or repeats'],
  ] as const;
  return (
    <ul className="flex flex-col gap-xs text-body-sm">
      {checks.map(([ok, text]) => (
        <li key={text} className="flex items-center gap-sm">
          <Icon
            name={ok ? 'check_circle' : 'close'}
            size={18}
            className={ok ? 'text-success-fg' : 'text-error-fg'}
          />
          <span className="text-on-surface">
            <span className="sr-only">{ok ? 'Yes: ' : 'No: '}</span>
            {text}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Meter({ level }: { level: number }) {
  const color = level <= 1 ? 'bg-error-fg' : level === 2 ? 'bg-warning-fg' : 'bg-success-fg';
  return (
    <div className="flex flex-col gap-md">
      <div className="flex gap-xs" aria-hidden="true">
        {LEVELS.map((name, i) => (
          <span
            key={name}
            className={`h-2.5 flex-1 rounded-full ${i <= level ? color : 'bg-border-strong'}`}
          />
        ))}
      </div>
      {level < 3 && (
        <p className="text-body-sm text-on-surface">
          To make it strong, take four words that have nothing to do with each other, such as{' '}
          <code className="font-mono font-semibold">river-candle-47-moss</code>, or use a generated
          one.
        </p>
      )}
    </div>
  );
}

export function PasswordStrengthChecker({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    resultHeading: 'Estimate',
    fields: [
      {
        type: 'text',
        id: 'password',
        label: 'Password',
        default: '',
        secret: true,
        hint: 'It is not sent or saved. One built like yours is safer to try than your real one.',
      },
    ],
    extra: (values) => (
      <>
        <Checks password={String(values['password'])} />
        <a href="/password-generator" className={buttonClass('tonal', 'md')}>
          Make a strong password
        </a>
      </>
    ),
    convert: (values) => {
      const result = engine(String(values['password']), undefined, { progress: () => undefined });
      if (!result.ok)
        return {
          ok: false,
          message: result.diagnostics[0]?.message ?? 'Check the values.',
          quiet: values['password'] === '',
        };
      const data = result.data as StrengthData;
      const level = LEVELS.indexOf(data.verdict);
      const time = data.rows.find((row) => row.id === 'time')?.value ?? '';
      return {
        ok: true,
        rows: data.rows,
        hero: {
          row: 'verdict',
          tone: level <= 1 ? 'bad' : level >= 3 ? 'good' : undefined,
          sentence: `Guessing it from a stolen fast hash takes ${time}.`,
        },
        visual: <Meter level={level} />,
        ...(data.problems.length ? { listTitle: 'What weakens it', listItems: data.problems } : {}),
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
