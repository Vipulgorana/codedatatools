import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'lorem-ipsum-generator',
  slug: 'lorem-ipsum-generator',
  name: 'Lorem Ipsum Generator',
  icon: 'notes',
  shortDescription: 'Make placeholder text by paragraph, sentence or word count.',
  primaryCategory: 'generator-tools',
  secondaryCategories: ['text-tools'],
  aliases: ['placeholder text', 'dummy text generator', 'filler text', 'latin text'],
  template: 'generate',
  io: { input: [], output: ['text'] },
  relatedToolIds: [
    'word-counter',
    'case-converter',
    'html-viewer',
    'random-string-generator',
    'text-repeater',
    'mock-data-generator',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-24',
  privacy: 'local',
  limits: {
    hardBytes: 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 512 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'lorem-ipsum', worker: 'never' },
  seo: {
    title: 'Lorem Ipsum Generator – Words or Paragraphs',
    description:
      'Generate Lorem Ipsum by the number of paragraphs, sentences or words you need. Copy it as plain text or with HTML paragraph tags.',
  },
  references: [
    {
      title: 'Cicero, De finibus bonorum et malorum, Book 1 (Latin text)',
      url: 'https://www.thelatinlibrary.com/cicero/fin1.shtml',
    },
    {
      title: 'HTML Standard, The p element',
      url: 'https://html.spec.whatwg.org/multipage/grouping-content.html#the-p-element',
    },
  ],
} satisfies ToolDefinition;
