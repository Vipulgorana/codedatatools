import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'json-to-csharp',
  slug: 'json-to-csharp',
  name: 'JSON to C#',
  icon: 'code',
  shortDescription:
    'Turn a JSON response into C# classes or records for System.Text.Json or Newtonsoft.Json.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: [
    'json to c#',
    'json to c# class',
    'json2csharp',
    'json to csharp class',
    'c# class from json',
    'json to c# record',
  ],
  template: 'transform',
  io: { input: ['json'], output: ['text'] },
  relatedToolIds: ['json-to-typescript', 'json-to-java', 'json-schema-generator', 'json-formatter'],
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
  engine: { module: 'json-to-csharp', worker: 'threshold' },
  seo: {
    title: 'JSON to C# – Classes and Records from a Sample',
    description:
      'Paste JSON and get C# classes or records with the right attributes, nullable types and dates, for System.Text.Json or Newtonsoft.Json.',
  },
  references: [
    {
      title: 'Serialize and deserialize JSON with System.Text.Json',
      url: 'https://learn.microsoft.com/en-us/dotnet/standard/serialization/system-text-json/overview',
    },
    {
      title: 'Json.NET documentation: Serialization attributes',
      url: 'https://www.newtonsoft.com/json/help/html/SerializationAttributes.htm',
    },
  ],
} satisfies ToolDefinition;
