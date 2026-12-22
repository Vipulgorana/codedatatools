import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'json-to-yaml',
  slug: 'json-to-yaml',
  name: 'JSON to YAML',
  icon: 'swap_horiz',
  shortDescription: 'Convert JSON to readable YAML 1.2 locally without unsafe tags or rounding.',
  primaryCategory: 'json-tools',
  secondaryCategories: ['yaml-tools'],
  aliases: ['convert json to yaml', 'json yaml converter'],
  template: 'transform',
  io: { input: ['json'], output: ['yaml'] },
  relatedToolIds: ['yaml-to-json', 'json-to-xml', 'json-to-csv'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-22',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'json-to-yaml', worker: 'threshold' },
  seo: {
    title: 'JSON to YAML Converter – YAML 1.2 Output',
    description:
      'Convert JSON to clean YAML 1.2 in your browser. Safely quotes ambiguous words like yes/no/true, preserves large numbers and key order, and avoids unsafe tags.',
  },
  references: [
    {
      title: 'YAML 1.2.2 — Ain’t Markup Language Specification',
      url: 'https://yaml.org/spec/1.2.2/',
    },
    {
      title: 'RFC 8259 — The JavaScript Object Notation (JSON) Data Interchange Format',
      url: 'https://datatracker.ietf.org/doc/html/rfc8259',
    },
  ],
} satisfies ToolDefinition;
