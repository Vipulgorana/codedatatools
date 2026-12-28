import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'css-gradient-generator',
  slug: 'css-gradient-generator',
  name: 'CSS Gradient Generator',
  icon: 'gradient',
  shortDescription: 'Mix colors into a linear, radial or conic gradient and copy the CSS.',
  primaryCategory: 'css-tools',
  secondaryCategories: [],
  aliases: [
    'css gradient',
    'gradient generator',
    'linear gradient',
    'radial gradient',
    'conic gradient',
    'background gradient',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: [
    'color-converter',
    'color-contrast-checker',
    'css-formatter',
    'image-color-picker',
    'color-palette-generator',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 64 * 1024,
    softBytes: 64 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 5000,
  },
  engine: { module: 'css-gradient', worker: 'never' },
  seo: {
    title: 'CSS Gradient Generator',
    description:
      'Build a linear, radial or conic gradient with up to ten colors, watch it change and copy the CSS. Can keep the middle from going gray.',
  },
  references: [
    {
      title: 'CSS Images Module Level 4: Gradients',
      url: 'https://www.w3.org/TR/css-images-4/#gradients',
    },
  ],
} satisfies ToolDefinition;
