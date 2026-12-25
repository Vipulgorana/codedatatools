import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'roman-numeral-converter',
  slug: 'roman-numeral-converter',
  name: 'Roman Numeral Converter',
  icon: 'swap_horiz',
  shortDescription: 'Turn a number into a Roman numeral, or read one, with each step shown.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: ['roman numerals', 'number to roman', 'roman to number', 'mcmxciv', 'roman number'],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: [
    'number-base-converter',
    'morse-code-translator',
    'ascii-table',
    'unix-timestamp-converter',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 64 * 1024,
    softBytes: 64 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 5000,
  },
  engine: { module: 'roman-numerals', worker: 'never' },
  seo: {
    title: 'Roman Numeral Converter – Both Ways',
    description:
      'Convert a number from 1 to 3,999 to Roman numerals or read a numeral. Shows how it is put together and names spellings that are not standard.',
  },
  references: [
    {
      title: 'Unicode Standard: Number Forms',
      url: 'https://www.unicode.org/charts/PDF/U2150.pdf',
    },
  ],
} satisfies ToolDefinition;
