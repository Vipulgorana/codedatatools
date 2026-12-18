import type { Engine, EngineContext, EngineResult } from '../../workspace/contracts';
import { utf8ByteLength } from '../../workspace/utf8';

export const WORD_COUNT_HARD_BYTES = 10 * 1024 * 1024;
export const READING_WPM = 200;

export interface WordCountMetrics {
  words: number;
  graphemes: number;
  charactersNoSpaces: number;
  utf8Bytes: number;
  lines: number;
  paragraphs: number;
  sentencesApprox: number;
  readingTimeSeconds: number;
  readingTimeLabel: string;
  wpmAssumption: number;
}

const wordSegmenter = new Intl.Segmenter('und', { granularity: 'word' });
const graphemeSegmenter = new Intl.Segmenter('und', { granularity: 'grapheme' });
const sentenceSegmenter = new Intl.Segmenter('und', { granularity: 'sentence' });

const WHITESPACE_ONLY_RE = /^\s+$/u;

export function formatReadingTime(seconds: number): string {
  if (seconds <= 0) return '0 sec';
  if (seconds < 60) return `${seconds} sec`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem === 0 ? `${mins} min` : `${mins} min ${rem} sec`;
}

export function computeWordStats(input: string, ctx?: EngineContext): WordCountMetrics {
  ctx?.progress(0, 1);
  let words = 0;
  for (const seg of wordSegmenter.segment(input)) {
    if (seg.isWordLike) words++;
  }

  let graphemes = 0;
  let charactersNoSpaces = 0;
  for (const seg of graphemeSegmenter.segment(input)) {
    graphemes++;
    if (!WHITESPACE_ONLY_RE.test(seg.segment)) {
      charactersNoSpaces++;
    }
  }

  let sentencesApprox = 0;
  for (const seg of sentenceSegmenter.segment(input)) {
    if (seg.segment.trim().length > 0) sentencesApprox++;
  }

  const lines = input.length === 0 ? 0 : input.split(/\r\n|\r|\n/).length;
  const paragraphs =
    input.trim().length === 0
      ? 0
      : input.split(/(?:\r?\n\s*){2,}/).filter((block) => block.trim().length > 0).length;

  const utf8Bytes = utf8ByteLength(input);
  const readingTimeSeconds = words === 0 ? 0 : Math.max(1, Math.ceil((words / READING_WPM) * 60));
  const readingTimeLabel = formatReadingTime(readingTimeSeconds);

  ctx?.progress(1, 1);
  return {
    words,
    graphemes,
    charactersNoSpaces,
    utf8Bytes,
    lines,
    paragraphs,
    sentencesApprox,
    readingTimeSeconds,
    readingTimeLabel,
    wpmAssumption: READING_WPM,
  };
}

export function formatWordCountSummary(m: WordCountMetrics): string {
  return [
    `Words: ${m.words.toLocaleString('en-US')}`,
    `Characters (graphemes): ${m.graphemes.toLocaleString('en-US')}`,
    `Characters (no spaces): ${m.charactersNoSpaces.toLocaleString('en-US')}`,
    `UTF-8 bytes: ${m.utf8Bytes.toLocaleString('en-US')}`,
    `Lines: ${m.lines.toLocaleString('en-US')}`,
    `Paragraphs: ${m.paragraphs.toLocaleString('en-US')}`,
    `Sentences (approx.): ${m.sentencesApprox.toLocaleString('en-US')}`,
    `Reading time (~${m.wpmAssumption} WPM): ${m.readingTimeLabel}`,
  ].join('\n');
}

export const engine: Engine<Record<string, unknown> | undefined> = (
  input: string,
  _options?: Record<string, unknown>,
  ctx?: EngineContext,
): EngineResult => {
  const bytes = utf8ByteLength(input);
  if (bytes > WORD_COUNT_HARD_BYTES) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `Input is ${bytes.toLocaleString('en-US')} bytes; the limit is 10 MiB.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
  const metrics = computeWordStats(input, ctx);
  return {
    ok: true,
    output: formatWordCountSummary(metrics),
    data: metrics,
    diagnostics: [],
  };
};
