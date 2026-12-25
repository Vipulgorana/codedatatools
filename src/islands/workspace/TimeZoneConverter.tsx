import { engine, type TimeZoneData } from '../../engines/time-zone';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

function current(): { date: string; time: string } {
  const d = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return {
    date: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`,
    time: `${two(d.getHours())}:${two(d.getMinutes())}`,
  };
}

export function TimeZoneConverter({ name }: { name: string; sample: string; slug: string }) {
  const now = current();
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Convert',
    processIcon: 'schedule',
    resultHeading: 'The same moment',
    downloadName: 'times.json',
    fields: [
      { type: 'date', id: 'date', label: 'Date', default: now.date },
      { type: 'text', id: 'time', label: 'Time (24-hour)', default: now.time },
      { type: 'zone', id: 'from', label: 'From', default: 'local' },
      { type: 'zone', id: 'to1', label: 'To', default: 'UTC' },
      { type: 'zone', id: 'to2', label: 'Also to', default: 'America/New_York' },
      { type: 'zone', id: 'to3', label: 'And to', default: 'Asia/Tokyo' },
    ],
    convert: (values) => {
      const zone = (id: string) =>
        values[id] === 'local'
          ? Intl.DateTimeFormat().resolvedOptions().timeZone
          : String(values[id]);
      const targets = ['to1', 'to2', 'to3'].map(zone).join(', ');
      const result = engine(
        values['date']
          ? `${values['date']} ${String(values['time']).trim()} ${zone('from')} to ${targets}`
          : '',
        undefined,
        { progress: () => undefined },
      );
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Check the values.' };
      const data = result.data as TimeZoneData;
      return {
        ok: true,
        rows: data.rows,
        ...(data.note ? { info: data.note, infoTone: 'warning' as const } : {}),
        jsonPayload: Object.fromEntries(data.rows.map((row) => [row.label, row.value])),
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
