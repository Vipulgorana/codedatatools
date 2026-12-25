import type { Engine } from '../../workspace/contracts';
import { answer, problem } from '../settings-shared';

export const HEIC_CODES = ['HEIC_NOT_HEIC'] as const;
export const MAX_HEIC_BYTES = 50_000_000;

/** HEIC and HEIF files start with an `ftyp` box that names one of these brands. */
export const isHeicBytes = (bytes: Uint8Array) =>
  /^ftyp(?:heic|heix|heim|heis|hevc|hevx|mif1|msf1)/.test(
    String.fromCharCode(...bytes.subarray(4, 12)),
  );

export const outputName = (name: string, extension: string) =>
  `${name.replace(/\.(heic|heif)$/i, '') || 'photo'}.${extension}`;

/** A file name; the answer is the name of the JPG made from it. */
export const engine: Engine<unknown> = (input) => {
  const name = input.trim();
  return /\.(heic|heif)$/i.test(name)
    ? answer(outputName(name, 'jpg'))
    : problem('HEIC_NOT_HEIC', 'Choose a .heic or .heif photo.');
};
