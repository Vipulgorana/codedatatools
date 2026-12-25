import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'text-repeater',
  slug: 'text-repeater',
  name: 'Text Repeater',
  icon: 'content_copy',
  shortDescription:
    'Repeat a word or a paragraph many times, with a space, comma or new line between.',
  primaryCategory: 'text-tools',
  secondaryCategories: [],
  aliases: ['repeat text', 'repeat a word', 'text multiplier', 'copy text many times'],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['lorem-ipsum-generator', 'random-string-generator', 'remove-duplicate-lines'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 65536,
    softBytes: 65536,
    workerThresholdBytes: 65536,
    timeoutMs: 5000,
  },
  engine: { module: 'text-repeat', worker: 'never' },
  seo: {
    title: 'Text Repeater – Repeat Text Many Times',
    description:
      'Repeat any text up to 100,000 times and choose what goes between the copies, then copy the result.',
  },
  references: [
    {
      title: 'ECMAScript: String.prototype.repeat',
      url: 'https://tc39.es/ecma262/#sec-string.prototype.repeat',
    },
  ],
} satisfies ToolDefinition;
