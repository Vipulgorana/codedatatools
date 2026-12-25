import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'color-palette-generator',
  slug: 'color-palette-generator',
  name: 'Color Palette Generator',
  icon: 'palette',
  shortDescription: 'Build shades and matching color schemes from one base color.',
  primaryCategory: 'css-tools',
  secondaryCategories: [],
  aliases: [
    'color scheme generator',
    'palette generator',
    'complementary colors',
    'triadic colors',
    'color shades',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['color-converter', 'color-contrast-checker', 'css-gradient-generator'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 65536,
    softBytes: 65536,
    workerThresholdBytes: 65536,
    timeoutMs: 5000,
  },
  engine: { module: 'color-palette', worker: 'never' },
  seo: {
    title: 'Color Palette Generator – Shades and Schemes',
    description:
      'Start from one color and get light to dark shades and complementary, analogous and triadic schemes to copy as CSS.',
  },
  references: [
    { title: 'W3C: CSS Color Module Level 4', url: 'https://www.w3.org/TR/css-color-4/' },
  ],
} satisfies ToolDefinition;
