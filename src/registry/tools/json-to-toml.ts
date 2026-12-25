import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'json-to-toml',
  slug: 'json-to-toml',
  name: 'JSON to TOML',
  icon: 'data_object',
  shortDescription: 'Convert JSON to a TOML config file with tables, lists and dates.',
  primaryCategory: 'json-tools',
  secondaryCategories: ['yaml-tools'],
  aliases: ['convert json to toml', 'toml generator', 'json to pyproject.toml'],
  template: 'transform',
  io: { input: ['json'], output: ['text'] },
  relatedToolIds: ['toml-to-json', 'json-to-yaml', 'json-formatter', 'json-repair'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 5 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'json-to-toml', worker: 'threshold' },
  seo: {
    title: 'JSON to TOML – Tables Instead of Brackets',
    description:
      'Convert JSON to readable TOML. Objects become tables, lists of objects become [[tables]], and you are told about every null, which TOML does not have.',
  },
  references: [
    { title: 'TOML v1.0.0', url: 'https://toml.io/en/v1.0.0' },
    {
      title: 'RFC 8259: The JSON Data Interchange Format',
      url: 'https://datatracker.ietf.org/doc/html/rfc8259',
    },
  ],
} satisfies ToolDefinition;
