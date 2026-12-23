import {
  batchCells,
  batchColumns,
  convertTimestamp,
  convertTimestampBatch,
  isBatchInput,
  type TimestampBatchData,
  type TimestampDayMode,
  type TimestampUnitMode,
  type UnixTimestampOptions,
  type UnixTimestampData,
} from '../../engines/unix-timestamp';
import {
  FormConvertWorkspace,
  type FormConvertConfig,
  type FormConvertError,
  type FormConvertOutput,
} from './FormConvertWorkspace';

const COMMON_TIMEZONES = [
  { value: 'local', label: 'Browser local timezone' },
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'America/New_York' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles' },
  { value: 'Europe/London', label: 'Europe/London' },
  { value: 'Europe/Berlin', label: 'Europe/Berlin' },
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo' },
  { value: 'Australia/Sydney', label: 'Australia/Sydney' },
] as const;

/** "Start of day in Asia/Tokyo. " when the moments were moved, otherwise nothing. */
function dayPrefix(day: TimestampDayMode, timeZone: string): string {
  return day === 'exact' ? '' : `${day === 'start' ? 'Start' : 'End'} of day in ${timeZone}. `;
}

function convertLines(
  input: string,
  options: UnixTimestampOptions,
): FormConvertOutput | FormConvertError {
  const res = convertTimestampBatch(input, options);
  if (!res.ok) return { ok: false, message: res.diagnostics[0]?.message ?? 'Invalid timestamps.' };
  const data = res.data as TimestampBatchData;
  const total = data.items.length;
  const prefix = dayPrefix(options.day ?? 'exact', data.timeZone);
  return {
    ok: true,
    info:
      data.failed === 0
        ? `${prefix}Converted ${total} lines.`
        : `${prefix}Converted ${data.converted} of ${total} lines. The rest could not be read and are marked below.`,
    infoTone: data.failed === 0 ? 'info' : 'warning',
    rows: [],
    table: {
      columns: batchColumns(data.timeZone),
      rows: data.items.map((item) => ({
        id: `line-${item.line}`,
        cells: item.ok ? [item.input, ...batchCells(item.data)] : [item.input],
        ...(item.ok ? {} : { error: item.message }),
      })),
    },
    jsonPayload: data,
  };
}

export function UnixTimestampConverter({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Convert Timestamp',
    processIcon: 'schedule',
    resultHeading: 'Converted date & epoch values',
    downloadName: 'timestamp.json',
    fields: [
      {
        type: 'text',
        id: 'value',
        label: 'Unix timestamp or ISO 8601 date (one per line)',
        multiline: true,
        default: '1700000000',
        placeholder: 'e.g. 1700000000, 1700000000000, or 2026-12-18T12:00:00Z',
        monospace: true,
        presets: [
          { label: 'Now', value: () => String(Math.floor(Date.now() / 1000)) },
          { label: 'Epoch 0', value: '0' },
          { label: 'Y2038', value: '2147483647' },
        ],
      },
      {
        type: 'select',
        id: 'unit',
        label: 'Input interpretation',
        default: 'auto',
        choices: [
          { value: 'auto', label: 'Auto (by size, or date string)' },
          { value: 'seconds', label: 'Unix seconds' },
          { value: 'milliseconds', label: 'Unix milliseconds' },
          { value: 'microseconds', label: 'Unix microseconds' },
          { value: 'date', label: 'Date / ISO 8601 string' },
        ],
      },
      {
        type: 'select',
        id: 'timeZone',
        label: 'Target timezone',
        default: 'UTC',
        choices: COMMON_TIMEZONES,
      },
      {
        type: 'select',
        id: 'day',
        label: 'Time of day',
        default: 'exact',
        choices: [
          { value: 'exact', label: 'As entered' },
          { value: 'start', label: 'Start of day' },
          { value: 'end', label: 'End of day' },
        ],
      },
    ],
    convert: (vals) => {
      const input = String(vals['value'] ?? '');
      const unit = String(vals['unit'] ?? 'auto') as TimestampUnitMode;
      const timeZone = String(vals['timeZone'] ?? 'UTC');
      const day = String(vals['day'] ?? 'exact') as TimestampDayMode;
      if (isBatchInput(input)) return convertLines(input, { unit, timeZone, day });
      const res = convertTimestamp(input, { unit, timeZone, day });
      if (!res.ok) {
        return { ok: false, message: res.diagnostics[0]?.message ?? 'Invalid timestamp.' };
      }
      const d = res.data as UnixTimestampData;
      return {
        ok: true,
        info:
          dayPrefix(day, d.timeZone) +
          (d.note ??
            `Detected input as ${d.detectedMode} (leap seconds are not represented in Unix epoch time).`),
        rows: [
          { id: 'isoUtc', label: 'ISO 8601 (UTC)', value: d.isoUtc, monospace: true },
          { id: 'utcReadable', label: 'RFC 2822 (UTC)', value: d.utcReadable, monospace: true },
          {
            id: 'zonedFormatted',
            label: `Zoned (${d.timeZone})`,
            value: d.zonedFormatted,
            monospace: true,
          },
          {
            id: 'epochSeconds',
            label: 'Unix seconds',
            value: String(d.epochSeconds),
            monospace: true,
          },
          {
            id: 'epochMs',
            label: 'Unix milliseconds',
            value: String(d.epochMs),
            monospace: true,
          },
          {
            id: 'epochMicroseconds',
            label: 'Unix microseconds',
            value: d.epochMicroseconds,
            monospace: true,
          },
          { id: 'relativeTime', label: 'Relative time', value: d.relativeTime },
        ],
        jsonPayload: d,
      };
    },
  };

  return <FormConvertWorkspace config={config} />;
}
