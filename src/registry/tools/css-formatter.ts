import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'css-formatter',
  slug: 'css-formatter',
  name: 'CSS Formatter',
  icon: 'palette',
  shortDescription: 'Indent minified CSS so each rule and declaration can be read.',
  primaryCategory: 'css-tools',
  secondaryCategories: [],
  aliases: ['css beautifier', 'pretty print css', 'indent css'],
  template: 'transform',
  io: { input: ['css'], output: ['css'] },
  relatedToolIds: ['css-minifier', 'color-converter', 'html-formatter'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-29',
  privacy: 'local',
  limits: {
    hardBytes: 25_000_000,
    softBytes: 2_000_000,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 120_000,
  },
  engine: { module: 'css-format', worker: 'threshold' },
  seo: {
    title: 'CSS Formatter Online – Beautify & Indent CSS',
    description:
      'Turn a minified stylesheet into one declaration per line with 2 spaces, 4 spaces or tabs. Rule order, duplicates, comments and values stay as written.',
  },
  references: [
    {
      title: 'W3C CSS Syntax Module Level 3',
      url: 'https://www.w3.org/TR/css-syntax-3/',
    },
    {
      title: 'W3C CSS Custom Properties for Cascading Variables',
      url: 'https://www.w3.org/TR/css-variables-1/',
    },
  ],
} satisfies ToolDefinition;
