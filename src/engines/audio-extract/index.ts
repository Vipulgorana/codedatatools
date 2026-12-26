/** The size of the WAV file that holds the sound of a video. */
import type { Engine } from '../../workspace/contracts';
import { readTime, showTime } from '../audio-cut';
import { formatFileSize } from '../image-output';
import { answer, problem, readSettings } from '../settings-shared';

export const AUDIO_EXTRACT_CODES = ['EXTRACT_NO_LENGTH'] as const;

/** 16 bits per sample, after a header of 44 bytes. */
export const wavSize = (seconds: number, channels: number, rate: number) =>
  44 + Math.round(seconds * rate) * channels * 2;

/** `length=3:30`, `channels=2`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const seconds = readTime(o['length'] ?? '');
  if (!seconds) return problem('EXTRACT_NO_LENGTH', 'The video has no readable sound.');
  const channels = Number(o['channels'] ?? 2) === 1 ? 1 : 2;
  return answer(
    `WAV file: ${formatFileSize(wavSize(seconds, channels, 44100))}`,
    `Length: ${showTime(seconds)}, ${channels === 1 ? 'mono' : 'stereo'}, 44,100 samples a second`,
  );
};
