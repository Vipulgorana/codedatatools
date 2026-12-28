import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'json-viewer',
  slug: 'json-viewer',
  name: 'JSON Viewer',
  icon: 'account_tree',
  shortDescription: 'Browse JSON as a tree, filter it and copy the path to any value.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: ['json tree viewer', 'view json file', 'json explorer'],
  template: 'tree',
  io: { input: ['json'], output: ['json'] },
  relatedToolIds: [
    'json-formatter',
    'json-diff',
    'json-validator',
    'xml-viewer',
    'json-visualizer',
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
  engine: { module: 'json-viewer', worker: 'threshold' },
  seo: {
    title: 'JSON Viewer Online – JSON Tree Explorer',
    description:
      'Open a JSON file as a tree you can fold, filter and walk with the keyboard. Copy the JSONPath or value of any node. Long numbers stay exact.',
  },
  references: [
    {
      title: 'RFC 8259, The JavaScript Object Notation (JSON) Data Interchange Format',
      url: 'https://datatracker.ietf.org/doc/html/rfc8259',
    },
    {
      title: 'RFC 9535, JSONPath: Query Expressions for JSON',
      url: 'https://datatracker.ietf.org/doc/html/rfc9535',
    },
  ],
} satisfies ToolDefinition;
