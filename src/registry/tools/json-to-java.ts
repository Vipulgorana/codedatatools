import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'json-to-java',
  slug: 'json-to-java',
  name: 'JSON to Java',
  icon: 'code',
  shortDescription:
    'Turn a JSON response into Java records or classes with getters, for Jackson or Gson.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: [
    'json to java class',
    'json to pojo',
    'json to java object',
    'json to java record',
    'pojo generator',
  ],
  template: 'transform',
  io: { input: ['json'], output: ['text'] },
  relatedToolIds: [
    'json-to-kotlin',
    'json-to-csharp',
    'json-to-typescript',
    'json-schema-generator',
    'json-to-dart',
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
  engine: { module: 'json-to-java', worker: 'threshold' },
  seo: {
    title: 'JSON to Java – Records or POJOs from a Sample',
    description:
      'Paste JSON and get Java records, or classes with getters and setters. Names that Java does not allow are mapped for Jackson or Gson.',
  },
  references: [
    { title: 'JEP 395: Records', url: 'https://openjdk.org/jeps/395' },
    {
      title: 'Jackson annotations',
      url: 'https://github.com/FasterXML/jackson-annotations/wiki/Jackson-Annotations',
    },
    { title: 'Gson user guide', url: 'https://github.com/google/gson/blob/main/UserGuide.md' },
  ],
} satisfies ToolDefinition;
