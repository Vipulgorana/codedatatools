/** The size, length and bit rate of a video that is recorded again. */
import type { Engine } from '../../workspace/contracts';
import { readTime, showTime } from '../audio-cut';
import { answer, problem, readSettings } from '../settings-shared';

export const VIDEO_EDIT_CODES = ['VIDEO_BAD_RANGE', 'VIDEO_BAD_TARGET'] as const;

export type VideoMode = 'mute' | 'trim' | 'resize' | 'compress';

export const WIDTHS = ['1920', '1280', '854', '640', '426'] as const;

export interface VideoInfo {
  width: number;
  height: number;
  /** In seconds. */
  duration: number;
  /** In bytes. */
  size: number;
}

export interface VideoChoice {
  start?: string;
  end?: string;
  width?: string;
  /** Wanted size in MB. */
  target?: string | number;
}

export interface VideoPlan {
  from: number;
  to: number;
  width: number;
  height: number;
  videoBits: number;
  /** 0 leaves the sound out. */
  audioBits: number;
}

const AUDIO = 96_000;
const MIN_VIDEO = 80_000;
const MAX_VIDEO = 12_000_000;
/** Encoders want even sides. */
const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);
const clamp = (bits: number) => Math.round(Math.max(MIN_VIDEO, Math.min(MAX_VIDEO, bits)));

export function planVideo(
  mode: VideoMode,
  info: VideoInfo,
  choice: VideoChoice,
): VideoPlan | { code: (typeof VIDEO_EDIT_CODES)[number]; message: string } {
  const { duration } = info;
  let [from, to] = [0, duration];
  let width = info.width;
  // About the rate of the original, so that the result is no worse and not much larger.
  let videoBits = clamp((info.size * 8) / Math.max(duration, 0.1) - AUDIO);
  let audioBits = AUDIO;
  if (mode === 'mute') audioBits = 0;
  if (mode === 'trim') {
    const start = readTime(choice.start ?? '');
    const end = readTime(choice.end ?? '');
    if (start === null || end === null || end <= start || start >= duration)
      return {
        code: 'VIDEO_BAD_RANGE',
        message: 'Give a start and a later end inside the video, such as 0:05 and 0:20.',
      };
    [from, to] = [start, Math.min(end, duration)];
  }
  if (mode === 'resize') {
    width = Math.min(Number(choice.width) || info.width, info.width);
    videoBits = clamp(videoBits * (width / info.width) ** 1.5);
  }
  if (mode === 'compress') {
    const target = Number(choice.target);
    const wanted = (target * 8e6 * 0.95) / Math.max(duration, 0.1);
    if (!(target > 0) || target * 1e6 >= info.size || wanted < MIN_VIDEO + 32_000)
      return {
        code: 'VIDEO_BAD_TARGET',
        message:
          'Choose a size below that of the video. A long video cannot go below about 1 MB per minute.',
      };
    audioBits = wanted > 800_000 ? AUDIO : 32_000;
    videoBits = clamp(wanted - audioBits);
    // Few bits look better on a smaller picture.
    const fits = videoBits >= 2_500_000 ? 1920 : videoBits >= 1_200_000 ? 1280 : 854;
    width = Math.min(info.width, videoBits >= 500_000 ? fits : 640);
  }
  const scale = width / info.width;
  return {
    from,
    to,
    width: even(width),
    height: even(info.height * scale),
    videoBits,
    audioBits,
  };
}

/** The first format that the browser can record. MP4 plays in more places than WebM. */
export function pickType(
  supported: (type: string) => boolean,
): { mime: string; extension: 'mp4' | 'webm' } | null {
  const types = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  const mime = types.find(supported);
  return mime ? { mime, extension: mime.startsWith('video/mp4') ? 'mp4' : 'webm' } : null;
}

/** `mode=trim`, `video=1920x1080`, `length=1:30`, `megabytes=50`, plus the choices of the mode. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const [width = 0, height = 0] = (o['video'] ?? '').split('x').map(Number.parseFloat);
  const mode = (o['mode'] ?? 'mute') as VideoMode;
  const plan = planVideo(
    mode,
    {
      width,
      height,
      duration: readTime(o['length'] ?? '') ?? 0,
      size: Number(o['megabytes'] ?? 0) * 1e6,
    },
    o,
  );
  if ('code' in plan) return problem(plan.code, plan.message);
  return answer(
    `Picture: ${plan.width} × ${plan.height} px`,
    `Length: ${showTime(plan.to - plan.from)}`,
    plan.audioBits ? 'Sound: kept' : 'Sound: left out',
    `Takes about ${showTime(plan.to - plan.from)} to make`,
  );
};
