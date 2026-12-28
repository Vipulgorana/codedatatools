import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'curl-converter',
  slug: 'curl-converter',
  name: 'cURL Converter',
  icon: 'code_blocks',
  shortDescription: 'Turn a curl command into JavaScript, Python, PHP, Go or C# code.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: [
    'curl to python',
    'curl to javascript',
    'curl to fetch',
    'curl to code',
    'convert curl',
    'curl to php',
  ],
  template: 'transform',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['json-formatter', 'url-decoder', 'base64-encoder', 'http-status-codes'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 1024 * 1024,
    timeoutMs: 10000,
  },
  engine: { module: 'curl-convert', worker: 'threshold' },
  seo: {
    title: 'cURL Converter – curl to Python, Fetch, PHP, Go',
    description:
      'Paste a curl command and get the same request as JavaScript fetch, Python requests, PHP, Go or C#. Options that cannot be carried over are listed.',
  },
  references: [
    {
      title: 'curl, Manual page of the command',
      url: 'https://curl.se/docs/manpage.html',
    },
    {
      title: 'Everything curl, Copy as curl',
      url: 'https://everything.curl.dev/cmdline/copyas.html',
    },
    {
      title: 'MDN, Using the Fetch API',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch',
    },
  ],
} satisfies ToolDefinition;
