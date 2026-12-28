import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'binary-translator',
  slug: 'binary-translator',
  name: 'Binary Translator',
  icon: 'swap_horiz',
  shortDescription:
    'Translate text to binary code and binary back to text, with full UTF-8 support.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: [],
  aliases: ['binary to text', 'text to binary', 'binary code translator', 'binary decoder'],
  template: 'transform',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: [
    'hex-to-text',
    'number-base-converter',
    'base64-encoder',
    'html-entity-encoder',
    'caesar-cipher',
    'hex-calculator',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'binary-text', worker: 'threshold' },
  seo: {
    title: 'Binary Translator – Binary Code to Text',
    description:
      'Translate binary code to text or text to binary. Reads 7-bit and 8-bit groups, supports accents and emoji through UTF-8, and shows where an error is.',
  },
  references: [
    {
      title: 'RFC 3629, UTF-8, a transformation format of ISO 10646',
      url: 'https://www.rfc-editor.org/rfc/rfc3629',
    },
    {
      title: 'RFC 20, ASCII format for Network Interchange',
      url: 'https://www.rfc-editor.org/rfc/rfc20',
    },
  ],
} satisfies ToolDefinition;
