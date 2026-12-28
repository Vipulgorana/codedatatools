import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'ascii-table',
  slug: 'ascii-table',
  name: 'ASCII Table',
  icon: 'table_chart',
  shortDescription: 'Find any ASCII character by sign, name, decimal, hex or binary code.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: [
    'ascii',
    'ascii codes',
    'ascii chart',
    'character codes',
    'ascii to hex',
    'control characters',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: [
    'number-base-converter',
    'http-status-codes',
    'invisible-character-detector',
    'html-entity-encoder',
    'keyboard-tester',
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
  engine: { module: 'ascii-table', worker: 'never' },
  seo: {
    title: 'ASCII Table with Search',
    description:
      'All 128 ASCII characters with decimal, hex, octal and binary codes. Search by sign, name or code, and copy the character or its escape.',
  },
  references: [
    {
      title: 'RFC 20: ASCII format for Network Interchange',
      url: 'https://www.rfc-editor.org/rfc/rfc20',
    },
  ],
} satisfies ToolDefinition;
