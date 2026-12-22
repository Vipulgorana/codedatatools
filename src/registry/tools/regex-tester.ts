import type { ToolDefinition } from '../types';

export default {
  id: 'regex-tester',
  slug: 'regex-tester',
  name: 'Regex Tester',
  icon: 'regular_expression',
  shortDescription:
    'Test JavaScript regular expressions, capture groups, indices, and replacements in an isolated Web Worker.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: ['regular expression tester', 'regexp tester', 'js regex tester'],
  template: 'regex',
  io: { input: ['regex', 'text'], output: ['report'] },
  engine: { module: 'regex-test', worker: 'always' },
  limits: {
    hardBytes: 512 * 1024,
    softBytes: 64 * 1024,
    workerThresholdBytes: 0,
    timeoutMs: 2500,
  },
  relatedToolIds: ['text-diff', 'cron-expression-parser', 'case-converter'],
  featured: true,
  status: 'published',
  lastMeaningfulModified: '2026-12-22',
  privacy: 'local',
  seo: {
    title: 'Regex Tester Online – JavaScript Match & Replace',
    description:
      'Test ECMAScript regular expressions locally with capture groups, named groups, match indices, replace preview, and ReDoS worker timeout protection.',
  },
  references: [
    {
      title: 'ECMA-262 RegExp Specification (ECMAScript)',
      url: 'https://tc39.es/ecma262/multipage/text-processing.html#sec-regexp-regular-expression-objects',
    },
    {
      title: 'MDN Web Docs — Regular expressions in JavaScript',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions',
    },
  ],
} satisfies ToolDefinition;
