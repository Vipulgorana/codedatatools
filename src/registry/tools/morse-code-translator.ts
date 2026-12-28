import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'morse-code-translator',
  slug: 'morse-code-translator',
  name: 'Morse Code Translator',
  icon: 'swap_horiz',
  shortDescription: 'Translate text to Morse code and back, and listen to it.',
  primaryCategory: 'text-tools',
  secondaryCategories: [],
  aliases: ['morse code', 'morse', 'text to morse', 'morse to text', 'morse decoder', 'sos'],
  template: 'transform',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: [
    'roman-numeral-converter',
    'word-counter',
    'ascii-table',
    'case-converter',
    'caesar-cipher',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 1024 * 1024,
    softBytes: 256 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 10000,
  },
  engine: { module: 'morse', worker: 'threshold' },
  seo: {
    title: 'Morse Code Translator – Text, Code and Sound',
    description:
      'Type text or dots and dashes and read the translation. Play the code as sound at four speeds. Works with digits, punctuation and accents.',
  },
  references: [
    {
      title: 'ITU-R M.1677-1: International Morse code',
      url: 'https://www.itu.int/rec/R-REC-M.1677-1-200910-I/',
    },
  ],
} satisfies ToolDefinition;
