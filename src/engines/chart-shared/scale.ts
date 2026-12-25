/** Round axis steps for numbers, logarithms and dates. */

export function niceStep(span: number, count: number): number {
  const rough = span / Math.max(1, count);
  const power = 10 ** Math.floor(Math.log10(rough));
  const part = rough / power;
  return (part <= 1 ? 1 : part <= 2 ? 2 : part <= 2.5 ? 2.5 : part <= 5 ? 5 : 10) * power;
}

export interface Axis {
  min: number;
  max: number;
  step: number;
  ticks: number[];
  /** Position from 0 to 1. */
  at: (value: number) => number;
}

export function linearAxis(
  low: number,
  high: number,
  count: number,
  tight = false,
  whole = false,
): Axis {
  let min = low;
  let max = high;
  if (min === max) {
    const room = Math.abs(min) / 10 || 1;
    min -= room;
    max += room;
  }
  const nice = niceStep(max - min, count);
  // Half a person or half a visit means nothing.
  const step = whole ? Math.max(1, nice === 2.5 ? 5 : nice) : nice;
  if (!tight) {
    min = Math.floor(min / step + 1e-9) * step;
    max = Math.ceil(max / step - 1e-9) * step;
  }
  const ticks: number[] = [];
  const first = Math.ceil(min / step - 1e-9);
  for (let i = first; i * step <= max + step * 1e-9 && ticks.length < 100; i++)
    ticks.push(Number((i * step).toPrecision(12)) || 0);
  return { min, max, step, ticks, at: (v) => (v - min) / (max - min) };
}

export function logAxis(low: number, high: number): Axis {
  const from = Math.floor(Math.log10(low) + 1e-9);
  const to = Math.max(from + 1, Math.ceil(Math.log10(high) - 1e-9));
  const every = Math.ceil((to - from) / 8);
  const ticks: number[] = [];
  for (let p = from; p <= to; p += every) {
    ticks.push(Number(`1e${p}`));
    if (to - from <= 2) for (const m of [2, 5]) if (p < to) ticks.push(Number(`${m}e${p}`));
  }
  return {
    min: 10 ** from,
    max: 10 ** to,
    step: 10 ** Math.min(from, 0),
    ticks,
    at: (v) => (Math.log10(v) - from) / (to - from),
  };
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const FIXED = [
  SECOND,
  5 * SECOND,
  15 * SECOND,
  30 * SECOND,
  MINUTE,
  5 * MINUTE,
  15 * MINUTE,
  30 * MINUTE,
  HOUR,
  3 * HOUR,
  6 * HOUR,
  12 * HOUR,
  DAY,
  2 * DAY,
  7 * DAY,
  14 * DAY,
];
const MONTH = 30.4 * DAY;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = (n: number) => String(n).padStart(2, '0');

export function timeAxis(
  min: number,
  max: number,
  count: number,
): Axis & { label: (t: number) => string } {
  if (min === max) {
    min -= DAY;
    max += DAY;
  }
  const rough = (max - min) / Math.max(1, count);
  const at = (v: number) => (v - min) / (max - min);
  const ticks: number[] = [];
  const fixed = FIXED.find((s) => s >= rough);
  if (fixed) {
    // Weeks start on a Monday; day 0 was a Thursday.
    const shift = fixed >= 7 * DAY ? 4 * DAY : 0;
    for (let t = Math.ceil((min - shift) / fixed) * fixed + shift; t <= max; t += fixed)
      ticks.push(t);
    const label = (t: number) => {
      const d = new Date(t);
      if (fixed >= DAY) return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()] ?? ''}`;
      const clock = `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
      if (fixed < MINUTE) return `${clock}:${two(d.getUTCSeconds())}`;
      return max - min > DAY && d.getUTCHours() === 0 && d.getUTCMinutes() === 0
        ? `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()] ?? ''}`
        : clock;
    };
    return { min, max, step: fixed, ticks, at, label };
  }
  const months = [1, 2, 3, 6].find((m) => m * MONTH >= rough);
  const every = months ?? Math.max(1, niceStep((max - min) / (12 * MONTH), count)) * 12;
  const start = new Date(min);
  let index = Math.floor((start.getUTCFullYear() * 12 + start.getUTCMonth()) / every) * every;
  for (; ticks.length < 100; index += every) {
    const t = Date.UTC(Math.floor(index / 12), index % 12, 1);
    if (t > max) break;
    if (t >= min) ticks.push(t);
  }
  const label = (t: number) => {
    const d = new Date(t);
    const year = String(d.getUTCFullYear());
    return every >= 12 ? year : `${MONTHS[d.getUTCMonth()] ?? ''} ${year}`;
  };
  return { min, max, step: every * MONTH, ticks, at, label };
}
