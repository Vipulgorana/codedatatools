import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'invisible-character-detector',
  slug: 'invisible-character-detector',
  name: 'Invisible Character Detector',
  icon: 'search',
  shortDescription:
    'Find and take out zero width spaces, no-break spaces and other hidden characters.',
  primaryCategory: 'text-tools',
  secondaryCategories: ['developer-tools'],
  aliases: [
    'zero width space detector',
    'hidden character finder',
    'remove invisible characters',
    'non breaking space remover',
    'unicode character detector',
    'text cleaner',
  ],
  template: 'transform',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['invisible-character', 'text-diff', 'remove-duplicate-lines', 'json-validator'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 1024 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'invisible-characters', worker: 'threshold' },
  seo: {
    title: 'Invisible Character Detector and Remover',
    description:
      'Paste a text to find zero width spaces, no-break spaces, direction marks and other hidden characters, see where they are, and copy a clean version.',
  },
  references: [
    {
      title: 'Unicode Standard Annex 14: Line breaking properties',
      url: 'https://www.unicode.org/reports/tr14/',
    },
    { title: 'Trojan Source: Invisible Vulnerabilities', url: 'https://trojansource.codes/' },
  ],
} satisfies ToolDefinition;
