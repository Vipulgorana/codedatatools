import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'jsonpath-tester',
  slug: 'jsonpath-tester',
  name: 'JSONPath Tester',
  icon: 'account_tree',
  shortDescription: 'Try a JSONPath expression on your JSON and see every value it finds.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: [
    'jsonpath online',
    'json path finder',
    'jsonpath evaluator',
    'json path tester',
    'jsonpath query',
  ],
  template: 'transform',
  io: { input: ['json'], output: ['json'] },
  relatedToolIds: ['json-viewer', 'json-formatter', 'regex-tester'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 5 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 1,
    timeoutMs: 5000,
  },
  engine: { module: 'json-path', worker: 'always' },
  seo: {
    title: 'JSONPath Tester – Try Expressions on Your JSON',
    description:
      'Test JSONPath on your own JSON and see the values or the path to each one. Follows RFC 9535, with filters, slices and functions such as length() and match().',
  },
  references: [
    {
      title: 'RFC 9535 — JSONPath: Query Expressions for JSON',
      url: 'https://datatracker.ietf.org/doc/html/rfc9535',
    },
    {
      title: 'RFC 9485 — I-Regexp: An Interoperable Regular Expression Format',
      url: 'https://datatracker.ietf.org/doc/html/rfc9485',
    },
  ],
} satisfies ToolDefinition;
