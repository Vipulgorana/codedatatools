import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'json-to-kotlin',
  slug: 'json-to-kotlin',
  name: 'JSON to Kotlin',
  icon: 'code',
  shortDescription:
    'Turn a JSON response into Kotlin data classes for kotlinx.serialization, Moshi or Gson.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: [
    'json to kotlin data class',
    'json to kotlin class',
    'kotlin data class generator',
    'json to data class',
  ],
  template: 'transform',
  io: { input: ['json'], output: ['text'] },
  relatedToolIds: ['json-to-java', 'json-to-dart', 'json-to-typescript', 'json-schema-generator'],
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
  engine: { module: 'json-to-kotlin', worker: 'threshold' },
  seo: {
    title: 'JSON to Kotlin – Data Classes from a Sample',
    description:
      'Paste JSON and get Kotlin data classes with nullable types and defaults, annotated for kotlinx.serialization, Moshi or Gson.',
  },
  references: [
    {
      title: 'Kotlin documentation: Serialization',
      url: 'https://kotlinlang.org/docs/serialization.html',
    },
    { title: 'Moshi', url: 'https://github.com/square/moshi' },
  ],
} satisfies ToolDefinition;
