import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'css-formatter',
  slug: 'css-formatter',
  name: 'CSS Formatter',
  icon: 'css',
  shortDescription:
    'Format and indent CSS stylesheets locally while preserving comments, custom properties, @media rules, and cascade order.',
  primaryCategory: 'css-tools',
  secondaryCategories: [],
  aliases: ['css beautifier', 'pretty print css', 'indent css'],
  template: 'transform',
  io: { input: ['css'], output: ['css'] },
  relatedToolIds: ['css-minifier', 'html-formatter'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'css-format', worker: 'threshold' },
  seo: {
    title: 'CSS Formatter Online – Beautify & Indent CSS',
    description:
      'Format and beautify CSS locally in your browser with configurable indentation. Preserves comments, @media queries, CSS custom properties, calc() spacing, and declaration order.',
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
