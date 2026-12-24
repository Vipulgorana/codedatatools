import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'json-to-dart',
  slug: 'json-to-dart',
  name: 'JSON to Dart',
  icon: 'code',
  shortDescription:
    'Turn a JSON response into Dart classes with fromJson and toJson, ready for Flutter.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: [
    'json to dart class',
    'json to dart model',
    'flutter json to model',
    'quicktype dart',
    'json to flutter',
  ],
  template: 'transform',
  io: { input: ['json'], output: ['text'] },
  relatedToolIds: [
    'json-to-kotlin',
    'json-to-typescript',
    'json-formatter',
    'json-schema-generator',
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
  engine: { module: 'json-to-dart', worker: 'threshold' },
  seo: {
    title: 'JSON to Dart – Model Classes with fromJson',
    description:
      'Paste JSON and get null-safe Dart classes with fromJson and toJson. No package and no build step needed, so it works in any Flutter app.',
  },
  references: [
    {
      title: 'Flutter documentation: JSON and serialization',
      url: 'https://docs.flutter.dev/data-and-backend/serialization/json',
    },
    { title: 'Dart documentation: Sound null safety', url: 'https://dart.dev/null-safety' },
  ],
} satisfies ToolDefinition;
