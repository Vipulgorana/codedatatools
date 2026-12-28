import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'invisible-character',
  slug: 'invisible-character',
  name: 'Invisible Character',
  icon: 'text_fields',
  shortDescription:
    'Copy a blank character for a name, message or caption, and check what you pasted.',
  primaryCategory: 'text-tools',
  secondaryCategories: [],
  aliases: [
    'blank character',
    'empty character',
    'invisible text',
    'blank space copy and paste',
    'hangul filler',
    'zero width space copy',
  ],
  template: 'generate',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: [
    'invisible-character-detector',
    'word-counter',
    'html-entity-encoder',
    'lorem-ipsum-generator',
    'fancy-text-generator',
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
  engine: { module: 'blank-characters', worker: 'never' },
  seo: {
    title: 'Invisible Character – Copy a Blank Space',
    description:
      'Copy an invisible character with one click: Hangul filler, Braille blank, zero width space and others. Then paste it back to check that it worked.',
  },
  references: [
    {
      title: 'Unicode chart: Hangul Compatibility Jamo',
      url: 'https://www.unicode.org/charts/PDF/U3130.pdf',
    },
    {
      title: 'Unicode chart: General Punctuation',
      url: 'https://www.unicode.org/charts/PDF/U2000.pdf',
    },
  ],
} satisfies ToolDefinition;
