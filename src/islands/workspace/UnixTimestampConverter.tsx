import {
  convertTimestamp,
  type TimestampUnitMode,
  type UnixTimestampData,
} from '../../engines/unix-timestamp';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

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
        label: 'Unix timestamp or ISO 8601 date',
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
          { value: 'auto', label: 'Auto (≥ 1e11 = ms, else s; or date string)' },
          { value: 'seconds', label: 'Unix seconds' },
          { value: 'milliseconds', label: 'Unix milliseconds' },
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
    ],
    convert: (vals) => {
      const input = String(vals['value'] ?? '');
      const unit = String(vals['unit'] ?? 'auto') as TimestampUnitMode;
      const timeZone = String(vals['timeZone'] ?? 'UTC');
      const res = convertTimestamp(input, { unit, timeZone });
      if (!res.ok) {
        return { ok: false, message: res.diagnostics[0]?.message ?? 'Invalid timestamp.' };
      }
      const d = res.data as UnixTimestampData;
      return {
        ok: true,
        info:
          d.note ??
          `Detected input as ${d.detectedMode} (leap seconds are not represented in Unix epoch time).`,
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
          { id: 'relativeTime', label: 'Relative time', value: d.relativeTime },
        ],
        jsonPayload: d,
      };
    },
  };

  return <FormConvertWorkspace config={config} />;
}
