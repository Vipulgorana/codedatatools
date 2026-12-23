import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'json-to-yaml',
  slug: 'json-to-yaml',
  name: 'JSON to YAML',
  icon: 'swap_horiz',
  shortDescription: 'Turn JSON into block-style YAML without changing value types.',
  primaryCategory: 'json-tools',
  secondaryCategories: ['yaml-tools'],
  aliases: ['convert json to yaml', 'json yaml converter'],
  template: 'transform',
  io: { input: ['json'], output: ['yaml'] },
  relatedToolIds: ['yaml-validator', 'yaml-to-json', 'json-to-xml', 'json-to-csv'],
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
  engine: { module: 'json-to-yaml', worker: 'threshold' },
  seo: {
    title: 'JSON to YAML Converter – YAML 1.2 Output',
    description:
      'Convert JSON to block-style YAML for config files. Strings such as yes, NO or 1.10 stay quoted so they remain strings, and number digits are kept.',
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
