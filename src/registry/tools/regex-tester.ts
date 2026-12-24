import type { ToolDefinition } from '../types';

export default {
  id: 'regex-tester',
  slug: 'regex-tester',
  name: 'Regex Tester',
  icon: 'regular_expression',
  shortDescription: 'Test a JavaScript regular expression and see its matches and capture groups.',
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
  lastMeaningfulModified: '2026-12-24',
  privacy: 'local',
  seo: {
    title: 'Regex Tester – JS Regular Expression Tester',
    description:
      'Try a JavaScript regular expression on sample text and see matches, groups and replacements. A slow pattern is stopped before it freezes the tab.',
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
