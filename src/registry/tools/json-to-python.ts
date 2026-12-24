import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'json-to-python',
  slug: 'json-to-python',
  name: 'JSON to Python',
  icon: 'code',
  shortDescription: 'Turn a JSON response into Pydantic models, dataclasses or TypedDicts.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: [
    'json to pydantic',
    'json to python class',
    'json to dataclass',
    'json to typeddict',
    'json to python dict',
  ],
  template: 'transform',
  io: { input: ['json'], output: ['text'] },
  relatedToolIds: ['json-schema-generator', 'json-to-typescript', 'json-to-go', 'json-repair'],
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
  engine: { module: 'json-to-python', worker: 'threshold' },
  seo: {
    title: 'JSON to Python – Pydantic, Dataclass or TypedDict',
    description:
      'Paste JSON and get Pydantic models, dataclasses or TypedDicts with type hints for lists, optional fields and dates. For Python 3.11 and newer.',
  },
  references: [
    { title: 'Pydantic: Models', url: 'https://docs.pydantic.dev/latest/concepts/models/' },
    {
      title: 'Python documentation: dataclasses',
      url: 'https://docs.python.org/3/library/dataclasses.html',
    },
    {
      title: 'PEP 655: Marking individual TypedDict items as required',
      url: 'https://peps.python.org/pep-0655/',
    },
  ],
} satisfies ToolDefinition;
