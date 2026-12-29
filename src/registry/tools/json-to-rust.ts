import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'json-to-rust',
  slug: 'json-to-rust',
  name: 'JSON to Rust',
  icon: 'code',
  shortDescription: 'Turn a JSON sample into Rust structs with serde attributes.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: [
    'json to rust struct',
    'json to serde',
    'json2rust',
    'rust struct generator',
    'serde struct generator',
  ],
  template: 'transform',
  io: { input: ['json'], output: ['text'] },
  relatedToolIds: ['json-to-go', 'json-to-typescript', 'json-to-kotlin', 'json-schema-generator'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-27',
  privacy: 'local',
  limits: {
    hardBytes: 25_000_000,
    softBytes: 2_000_000,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 120_000,
  },
  engine: { module: 'json-to-rust', worker: 'threshold' },
  seo: {
    title: 'JSON to Rust – serde Structs from a Sample',
    description:
      'Paste JSON and get Rust structs with serde derive and rename attributes. Fields missing in some items become Option. Runs in your browser.',
  },
  references: [
    {
      title: 'Serde field attributes',
      url: 'https://serde.rs/field-attrs.html',
    },
  ],
} satisfies ToolDefinition;
