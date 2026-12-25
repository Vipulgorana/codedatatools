import type { Engine } from '../../workspace/contracts';
import { answer, problem, readSettings } from '../settings-shared';

export const AUDIO_CUT_CODES = ['AUDIOCUT_BAD_RANGE'] as const;

/** A WAV file with 16 bits per sample, from the part between two sample numbers. */
export function encodeWav(
  channels: readonly Float32Array[],
  rate: number,
  from: number,
  to: number,
  fadeSamples = 0,
): Uint8Array<ArrayBuffer> {
  const count = Math.max(0, to - from);
  const size = count * channels.length * 2;
  const view = new DataView(new ArrayBuffer(44 + size));
  const text = (at: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(at + i, value.charCodeAt(i));
  };
  text(0, 'RIFF');
  view.setUint32(4, 36 + size, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels.length, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * channels.length * 2, true);
  view.setUint16(32, channels.length * 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, size, true);
  const fade = Math.min(fadeSamples, Math.floor(count / 2));
  let at = 44;
  for (let i = 0; i < count; i++) {
    const volume = fade ? Math.min(1, i / fade, (count - 1 - i) / fade) : 1;
    for (const channel of channels) {
      const sample = Math.max(-1, Math.min(1, (channel[from + i] ?? 0) * volume));
      view.setInt16(at, Math.round(sample * 32767), true);
      at += 2;
    }
  }
  return new Uint8Array(view.buffer);
}

/** `1:05.5`, `65.5` or `1:02:03` as seconds; null for anything else. */
export function readTime(value: string): number | null {
  if (!/^\d+(:[0-5]?\d){0,2}(\.\d+)?$/.test(value.trim())) return null;
  return value
    .trim()
    .split(':')
    .reduce((total, part) => total * 60 + Number(part), 0);
}

export const showTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`;

/** `start=0:05`, `end=0:12.5`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const start = readTime(o['start'] ?? '');
  const end = readTime(o['end'] ?? '');
  if (start === null || end === null || end <= start)
    return problem('AUDIOCUT_BAD_RANGE', 'Give a start and a later end, such as 0:05 and 0:12.');
  return answer(`${showTime(end - start)} long`);
};
