import { engine, type AgeData } from '../../engines/age-calculator';
import { Choices, DateField, longDay, todayIso } from './answer-parts';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

const dayMs = 86_400_000;

/** How far the year between two birthdays has gone. */
function YearBar({ born, on }: { born: string; on: string }) {
  const at = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
  const birthday = (year: number) => {
    const [, month = 1, day = 1] = born.split('-').map(Number);
    // 29 February falls on 28 February in other years, as in the engine.
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return Date.UTC(year, month - 1, Math.min(day, last));
  };
  const year = Number(on.slice(0, 4));
  const next = birthday(year) >= at(on) ? birthday(year) : birthday(year + 1);
  const before = birthday(new Date(next).getUTCFullYear() - 1);
  const left = Math.round((next - at(on)) / dayMs);
  const done = Math.max(0, Math.min(1, (at(on) - before) / (next - before)));
  return (
    <div>
      <div className="h-2.5 overflow-hidden rounded-full bg-border-strong" aria-hidden="true">
        <div className="h-full bg-primary" style={{ width: `${done * 100}%` }} />
      </div>
      <p className="pt-xs text-body-sm text-on-surface">
        {left === 0 ? (
          <strong>Birthday today</strong>
        ) : (
          <>
            <strong>
              {left} {left === 1 ? 'day' : 'days'}
            </strong>{' '}
            until the next birthday
          </>
        )}
      </p>
    </div>
  );
}

export function AgeCalculator({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    resultHeading: 'Age',
    fields: [
      { type: 'date', id: 'born', label: 'Date of birth', default: '2000-01-01' },
      { type: 'date', id: 'on', label: 'Age on', default: todayIso() },
    ],
    form: (values, set) => {
      const other = values['on'] !== todayIso();
      return (
        <>
          <DateField
            id="fc-born"
            label="Date of birth"
            value={String(values['born'])}
            onChange={(born) => set({ born })}
          />
          <Choices
            label="Age on"
            value={other ? 'other' : 'today'}
            choices={[
              { value: 'today', label: 'Today' },
              { value: 'other', label: 'Another date' },
            ]}
            // A year from today is a start that can be changed.
            onChoose={(choice) =>
              set({
                on:
                  choice === 'today'
                    ? todayIso()
                    : `${Number(todayIso().slice(0, 4)) + 1}${todayIso().slice(4)}`,
              })
            }
          />
          {other && (
            <DateField
              id="fc-on"
              label="The other date"
              value={String(values['on'])}
              onChange={(on) => set({ on })}
            />
          )}
        </>
      );
    },
    convert: (values) => {
      const result = engine(
        values['born'] && values['on'] ? `${values['born']} to ${values['on']}` : '',
        undefined,
        { progress: () => undefined },
      );
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Check the values.' };
      const data = result.data as AgeData;
      const [years = '', ...rest] = (data.rows[0]?.value ?? '').split(', ');
      const born = String(values['born']);
      const on = String(values['on']);
      return {
        ok: true,
        rows: data.rows,
        hero: {
          row: 'age',
          value: years,
          small: rest.join(', '),
          sentence: `on ${longDay(on)}`,
        },
        visual: <YearBar born={born} on={on} />,
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
