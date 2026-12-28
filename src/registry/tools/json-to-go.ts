import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'json-to-go',
  slug: 'json-to-go',
  name: 'JSON to Go',
  icon: 'code',
  shortDescription:
    'Turn a JSON response into Go structs with json tags, formatted as gofmt does it.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: [
    'json to go struct',
    'json to golang',
    'json2go',
    'json to golang struct',
    'go struct generator',
  ],
  template: 'transform',
  io: { input: ['json'], output: ['text'] },
  relatedToolIds: [
    'json-to-typescript',
    'json-to-python',
    'json-schema-generator',
    'yaml-to-json',
    'json-to-rust',
  ],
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
  engine: { module: 'json-to-go', worker: 'threshold' },
  seo: {
    title: 'JSON to Go – Structs with JSON Tags',
    description:
      'Paste JSON and get Go structs with json tags. Fields that are missing in some items become pointers with omitempty, and dates become time.Time.',
  },
  references: [
    { title: 'Go package encoding/json', url: 'https://pkg.go.dev/encoding/json' },
    {
      title: 'Go Code Review Comments: Initialisms',
      url: 'https://go.dev/wiki/CodeReviewComments#initialisms',
    },
  ],
} satisfies ToolDefinition;
