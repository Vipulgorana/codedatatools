import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'css-minifier',
  slug: 'css-minifier',
  name: 'CSS Minifier',
  icon: 'compress',
  shortDescription:
    'Remove comments and unneeded spaces from CSS without merging or reordering rules.',
  primaryCategory: 'css-tools',
  secondaryCategories: [],
  aliases: ['compress css', 'css compressor', 'minify css'],
  template: 'transform',
  io: { input: ['css'], output: ['css'] },
  relatedToolIds: ['css-formatter', 'color-converter', 'html-minifier'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'css-minify', worker: 'threshold' },
  seo: {
    title: 'CSS Minifier Online – Compress CSS Code',
    description:
      'Minify CSS online by removing comments and spaces. Rule order, custom properties and license comments stay, and nothing is merged or rewritten.',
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
