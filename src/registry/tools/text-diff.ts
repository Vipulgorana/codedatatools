import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'text-diff',
  slug: 'text-diff',
  name: 'Text Diff',
  icon: 'difference',
  shortDescription:
    'Compare two plain-text blocks by line, word, or character locally with side-by-side and unified diff views.',
  primaryCategory: 'text-tools',
  secondaryCategories: [],
  aliases: ['compare text', 'diff checker', 'online text diff'],
  template: 'compare',
  io: { input: ['text'], output: ['report'] },
  relatedToolIds: ['json-diff', 'case-converter', 'word-counter'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 2 * 1024 * 1024,
    softBytes: 256 * 1024,
    workerThresholdBytes: 32 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'text-diff', worker: 'threshold' },
  seo: {
    title: 'Text Diff Online – Side-by-Side Line, Word & Char Diff',
    description:
      'Compare two texts side by side or unified locally in your browser. Supports line, word, and character diffs with ignore-whitespace and ignore-case options.',
  },
  references: [
    {
      title: 'Eugene W. Myers — An O(ND) Difference Algorithm and Its Variations (1986)',
      url: 'https://doi.org/10.1007/BF01840446',
    },
    {
      title: 'MDN — Web Workers API',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API',
    },
  ],
} satisfies ToolDefinition;
