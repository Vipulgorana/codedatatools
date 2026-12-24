import wordCounter from '../../registry/tools/word-counter';
import {
  engine,
  formatWordCountSummary,
  READING_WPM,
  type WordCountMetrics,
} from '../../engines/word-count';
import type { Engine } from '../../workspace/contracts';
import { TopWords } from './TopWords';
import { StatsWorkspace, type StatsWorkspaceConfig } from './StatsWorkspace';

export function WordCounter({
  name,
  sample,
  slug,
}: {
  name: string;
  sample: string;
  slug: string;
}) {
  const config: StatsWorkspaceConfig = {
    toolName: name,
    limits: wordCounter.limits,
    inputLabel: 'Input text',
    outputLabel: 'Text counts & estimates',
    sampleInput: sample,
    processLabel: 'Count Words',
    accept: '.txt,.md,text/plain',
    inputPlaceholder: 'Paste prose, CJK text, emoji, or articles to count locally…',
    downloadName: 'word-counts.json',
    assumptionNote: `Counts use locale-independent Intl.Segmenter word, grapheme cluster, and sentence boundaries. Reading time assumes ${READING_WPM} words per minute (approximate).`,
    autoPreferenceKey: 'cdt:ws:' + slug,
    formatResult: (res) => {
      const m = res.data as WordCountMetrics;
      return {
        cards: [
          { id: 'words', label: 'Words', value: m.words.toLocaleString('en-US') },
          {
            id: 'graphemes',
            label: 'Characters (graphemes)',
            value: m.graphemes.toLocaleString('en-US'),
          },
          {
            id: 'charactersNoSpaces',
            label: 'Chars (excl. spaces)',
            value: m.charactersNoSpaces.toLocaleString('en-US'),
          },
          { id: 'utf8Bytes', label: 'UTF-8 bytes', value: m.utf8Bytes.toLocaleString('en-US') },
          { id: 'lines', label: 'Lines', value: m.lines.toLocaleString('en-US') },
          { id: 'paragraphs', label: 'Paragraphs', value: m.paragraphs.toLocaleString('en-US') },
          {
            id: 'sentencesApprox',
            label: 'Sentences (approx.)',
            value: m.sentencesApprox.toLocaleString('en-US'),
          },
          { id: 'readingTime', label: 'Reading time (~200 WPM)', value: m.readingTimeLabel },
        ],
        summaryText: formatWordCountSummary(m),
        jsonText: JSON.stringify(m, null, 2) + '\n',
        details: m.words > 0 && <TopWords metrics={m} />,
      };
    },
  };

  return (
    <StatsWorkspace
      config={config}
      inlineEngine={engine as Engine<unknown>}
      createWorker={() =>
        new Worker(new URL('../../engines/word-count/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
    />
  );
}
