import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'jsonl-viewer',
  slug: 'jsonl-viewer',
  name: 'JSONL Viewer',
  icon: 'table_chart',
  shortDescription: 'View JSON Lines as a table and find the lines that are not valid.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: ['ndjson viewer', 'json lines viewer', 'jsonl validator', 'open jsonl file'],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['json-viewer', 'json-to-csv', 'json-validator'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 50_000_000,
    softBytes: 50_000_000,
    workerThresholdBytes: 50_000_000,
    timeoutMs: 5000,
  },
  engine: { module: 'jsonl-view', worker: 'never' },
  seo: {
    title: 'JSONL Viewer – Open and Check JSON Lines',
    description:
      'Open a JSONL or NDJSON file as a table, filter records and see which lines are broken. The file is read in your browser.',
  },
  references: [
    { title: 'JSON Lines', url: 'https://jsonlines.org/' },
    { title: 'RFC 8259: JSON', url: 'https://www.rfc-editor.org/rfc/rfc8259' },
  ],
} satisfies ToolDefinition;
