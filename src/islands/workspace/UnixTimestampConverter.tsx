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
import { Choices } from './answer-parts';
import {
  FormConvertWorkspace,
  type FormConvertConfig,
  type FormConvertError,
  type FormConvertOutput,
} from './FormConvertWorkspace';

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
  };
}

/** "15 November 2023, 3:43:20 am", or the row's own text for a year Intl cannot draw. */
function readable(ms: number, timeZone: string, part: 'moment' | 'weekday'): string {
  try {
    return new Intl.DateTimeFormat(
      'en-GB',
      part === 'weekday'
        ? { timeZone, weekday: 'long' }
        : {
            timeZone,
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
          },
    ).format(ms);
  } catch {
    return '';
  }
}

export function UnixTimestampConverter({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    resultHeading: 'The same moment in each format',
    selectionField: 'value',
    fields: [
      {
        type: 'text',
        id: 'value',
        label: 'Timestamp or date, one per line',
        multiline: true,
        default: '1700000000',
        placeholder: 'e.g. 1700000000, 1700000000000, or 2026-12-18T12:00:00Z',
        monospace: true,
        presets: [
          { label: 'Now', value: () => String(Math.floor(Date.now() / 1000)) },
          { label: '1970', value: '0' },
          { label: '2038', value: '2147483647' },
        ],
      },
      {
        type: 'select',
        id: 'unit',
        label: 'Read the input as',
        default: 'auto',
        choices: [
          { value: 'auto', label: 'Detect' },
          { value: 'seconds', label: 'Unix seconds' },
          { value: 'milliseconds', label: 'Unix milliseconds' },
          { value: 'microseconds', label: 'Unix microseconds' },
          { value: 'date', label: 'Date' },
        ],
      },
      {
        type: 'zone',
        id: 'timeZone',
        label: 'Time zone',
        default: Intl.DateTimeFormat().resolvedOptions().timeZone,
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
    lead: (values, set) => {
      const isDate = /\d[-/:]\d/.test(String(values['value']));
      return (
        <Choices
          label="Which way round"
          hideLabel
          value={isDate ? 'date' : 'number'}
          choices={[
            { value: 'number', label: 'Number to date' },
            { value: 'date', label: 'Date to number' },
          ]}
          // Starts from this moment, which is then typed over.
          onChoose={(way) => {
            const now = new Date();
            set({
              value:
                way === 'date'
                  ? now.toISOString().replace(/\.\d+Z$/, 'Z')
                  : String(Math.floor(now.getTime() / 1000)),
              unit: 'auto',
              day: 'exact',
            });
          }}
        />
      );
    },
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
      const fromDate = d.detectedMode === 'date-string';
      const moment = readable(d.epochMs, d.timeZone, 'moment');
      return {
        ok: true,
        hero: fromDate
          ? { row: 'epochSeconds', sentence: `Unix seconds for ${moment} in ${d.timeZone}.` }
          : {
              row: 'zonedFormatted',
              ...(moment && { value: moment }),
              sentence: `${readable(d.epochMs, d.timeZone, 'weekday')}, in ${d.timeZone}. That is ${d.relativeTime}.`,
            },
        info: `${dayPrefix(day, d.timeZone)}Read as ${d.detectedMode === 'date-string' ? 'a date' : d.detectedMode}.${d.note ? ` ${d.note}` : ''}`,
        rows: [
          { id: 'isoUtc', label: 'ISO 8601 (UTC)', value: d.isoUtc, monospace: true },
          { id: 'utcReadable', label: 'RFC 2822 (UTC)', value: d.utcReadable, monospace: true },
          {
            id: 'zonedFormatted',
            label: `In ${d.timeZone}`,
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
      };
    },
  };

  return <FormConvertWorkspace config={config} />;
}
