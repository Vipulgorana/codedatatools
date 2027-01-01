import { engine, type TimeZoneData } from '../../engines/time-zone';
import { buttonClass, iconButtonClass } from '../../components/ui/variants';
import { copyToClipboard } from '../../workspace/deliver';
import { Icon } from './Icon';
import { TimeZoneField } from './TimeZoneField';
import { DateField, inputClass, longDay, todayIso } from './answer-parts';
import {
  FormConvertWorkspace,
  type FormConvertConfig,
  type FormValues,
} from './FormConvertWorkspace';

const HOUR = 3_600_000;

const nowTime = () => {
  const d = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
};

const localZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const cities = (values: FormValues) => String(values['cities']).split(',').filter(Boolean);
const cityName = (zone: string) => (zone.split('/').pop() ?? zone).replace(/_/g, ' ');

function clock(ms: number, timeZone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hourCycle: 'h23',
      hour: '2-digit',
      minute: '2-digit',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .formatToParts(ms)
      .map((p) => [p.type, p.value]),
  );
  const hour = Number(parts['hour']);
  return {
    hour,
    time: `${((hour + 11) % 12) + 1}:${parts['minute']} ${hour < 12 ? 'am' : 'pm'}`,
    day: `${parts['year']}-${parts['month']}-${parts['day']}`,
  };
}

/** Office hours, the hours around them, and night. */
const shade = (hour: number) =>
  hour >= 9 && hour < 18
    ? 'bg-[light-dark(#86d9a5,#15803d)]'
    : hour >= 7 && hour < 22
      ? 'bg-[light-dark(#fde08a,#a16207)]'
      : 'bg-border-strong';

function Cities({
  instant,
  zones,
  values,
  set,
}: {
  instant: number;
  zones: readonly string[];
  values: FormValues;
  set: (patch: FormValues) => void;
}) {
  const hour = Number(String(values['time']).split(':')[0]);
  const minute = String(values['time']).split(':')[1] ?? '00';
  const atHour = (h: number) => set({ time: `${String(h).padStart(2, '0')}:${minute}` });
  return (
    <div className="flex flex-col">
      <label className="flex flex-wrap items-center gap-sm text-body-sm text-on-surface-secondary">
        Move the time
        <input
          type="range"
          min={0}
          max={23}
          value={hour}
          className="min-h-control min-w-40 flex-1 accent-primary"
          onChange={(e) => atHour(Number(e.target.value))}
        />
      </label>
      <ul className="divide-y divide-border">
        {zones.map((zone, index) => {
          const there = clock(instant, zone);
          return (
            <li
              key={`${index}-${zone}`}
              data-result-row={`zone-${index}`}
              className="flex flex-wrap items-center gap-x-md gap-y-xs py-xs"
            >
              <div className="min-w-40 flex-1 lg:max-w-44">
                <p className="text-body-md font-semibold text-on-surface">{cityName(zone)}</p>
                <p className="text-body-sm text-on-surface-secondary">
                  {zone}
                  {index === 0 ? ', from' : ''}
                </p>
              </div>
              <div className="w-48">
                <p className="text-2xl font-semibold text-on-surface">{there.time}</p>
                <p className="text-body-sm text-on-surface-secondary">{longDay(there.day)}</p>
              </div>
              {/* A pointer shortcut; the slider above does the same from the keyboard. */}
              <div
                aria-hidden="true"
                className="order-last flex h-7 w-full cursor-pointer gap-px lg:order-none lg:w-auto lg:flex-[3]"
                onClick={(e) => {
                  const box = e.currentTarget.getBoundingClientRect();
                  atHour(Math.min(23, Math.floor(((e.clientX - box.left) / box.width) * 24)));
                }}
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <span
                    key={h}
                    className={`flex-1 rounded-xs ${shade(clock(instant + (h - hour) * HOUR, zone).hour)} ${h === hour ? 'outline-2 outline-primary' : ''}`}
                  />
                ))}
              </div>
              <div className="flex gap-xs">
                <button
                  type="button"
                  className={iconButtonClass}
                  aria-label={`Copy ${cityName(zone)}`}
                  onClick={() =>
                    void copyToClipboard(`${cityName(zone)}: ${there.time}, ${longDay(there.day)}`)
                  }
                >
                  <Icon name="content_copy" size={16} />
                </button>
                {index > 0 && (
                  <button
                    type="button"
                    className={iconButtonClass}
                    aria-label={`Remove ${cityName(zone)}`}
                    onClick={() =>
                      set({
                        cities: cities(values)
                          .filter((_, i) => i !== index - 1)
                          .join(','),
                      })
                    }
                  >
                    <Icon name="close" size={16} />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-body-sm text-on-surface-secondary">
        Green is 9 am to 6 pm, yellow is morning and evening, gray is night. UTC:{' '}
        <span className="font-mono">{new Date(instant).toISOString().replace('.000Z', 'Z')}</span>
      </p>
    </div>
  );
}

function Fields({ values, set }: { values: FormValues; set: (patch: FormValues) => void }) {
  return (
    <div className="grid items-end gap-md sm:grid-cols-2 lg:grid-cols-4">
      <label className="flex flex-col gap-xs text-label-md text-on-surface-secondary">
        Time (24-hour)
        <input
          className={inputClass}
          value={String(values['time'])}
          onChange={(e) => set({ time: e.target.value })}
        />
      </label>
      <DateField
        id="fc-date"
        label="Date"
        value={String(values['date'])}
        onChange={(date) => set({ date })}
      />
      <TimeZoneField
        id="fc-from"
        label="From"
        value={String(values['from'])}
        onChange={(from) => set({ from })}
      />
      <TimeZoneField
        id="fc-add"
        label="Add a city"
        value=""
        placeholder="London, Tokyo..."
        onChange={(zone) => set({ cities: [...new Set([...cities(values), zone])].join(',') })}
      />
      <button
        type="button"
        className={`${buttonClass('secondary', 'sm')} justify-self-start`}
        onClick={() => set({ date: todayIso(), time: nowTime() })}
      >
        Now
      </button>
    </div>
  );
}

export function TimeZoneConverter({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    resultHeading: 'The same moment',
    stacked: true,
    fields: [
      { type: 'date', id: 'date', label: 'Date', default: todayIso() },
      { type: 'text', id: 'time', label: 'Time (24-hour)', default: nowTime() },
      { type: 'zone', id: 'from', label: 'From', default: localZone() },
      {
        type: 'text',
        id: 'cities',
        label: 'Cities',
        default: 'Europe/London,America/New_York,Asia/Tokyo',
      },
    ],
    form: (values, set) => <Fields values={values} set={set} />,
    convert: (values) => {
      const from = String(values['from']);
      const targets = cities(values);
      const result = engine(
        values['date']
          ? `${values['date']} ${String(values['time']).trim()} ${from} to ${targets.join(', ') || 'UTC'}`
          : '',
        undefined,
        { progress: () => undefined },
      );
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Check the values.' };
      const data = result.data as TimeZoneData;
      const instant = Date.parse(data.rows.find((row) => row.id === 'utc')?.value ?? '');
      return {
        ok: true,
        rows: data.rows,
        ...(data.note ? { info: data.note, infoTone: 'warning' as const } : {}),
        answer: (set) => (
          <Cities instant={instant} zones={[from, ...targets]} values={values} set={set} />
        ),
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
