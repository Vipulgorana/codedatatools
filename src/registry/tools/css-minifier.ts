import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'css-minifier',
  slug: 'css-minifier',
  name: 'CSS Minifier',
  icon: 'compress',
  shortDescription:
    'Safely minify CSS locally by removing insignificant whitespace and comments without reordering selectors or breaking calc().',
  primaryCategory: 'css-tools',
  secondaryCategories: [],
  aliases: ['compress css', 'css compressor', 'minify css'],
  template: 'transform',
  io: { input: ['css'], output: ['css'] },
  relatedToolIds: ['css-formatter', 'html-minifier'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'css-minify', worker: 'threshold' },
  seo: {
    title: 'CSS Minifier Online – Compress CSS Safely',
    description:
      'Minify CSS stylesheets locally in your browser without structural reordering. Preserves /*! */ license comments, CSS custom properties, @media keyword spaces, and calc() math spacing.',
  },
  references: [
    {
      title: 'W3C CSS Syntax Module Level 3',
      url: 'https://www.w3.org/TR/css-syntax-3/',
    },
    {
      title: 'W3C CSS Values and Units Level 3 — calc() whitespace rules',
      url: 'https://www.w3.org/TR/css-values-3/#calc-syntax',
    },
  ],
} satisfies ToolDefinition;
