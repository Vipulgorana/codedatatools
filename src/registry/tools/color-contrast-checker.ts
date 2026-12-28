import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'color-contrast-checker',
  slug: 'color-contrast-checker',
  name: 'Color Contrast Checker',
  icon: 'contrast',
  shortDescription:
    'Check whether text is readable on its background, and get the nearest color that is.',
  primaryCategory: 'css-tools',
  secondaryCategories: [],
  aliases: [
    'contrast checker',
    'wcag contrast',
    'color contrast',
    'contrast ratio',
    'accessibility contrast',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: [
    'color-converter',
    'css-gradient-generator',
    'image-color-picker',
    'px-to-rem',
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
  engine: { module: 'color-contrast', worker: 'never' },
  seo: {
    title: 'Color Contrast Checker – WCAG AA and AAA',
    description:
      'Enter a text color and a background and see the contrast ratio, which WCAG levels it passes and the closest color that would pass.',
  },
  references: [
    {
      title: 'WCAG 2.2: Contrast (Minimum)',
      url: 'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html',
    },
    {
      title: 'WCAG 2.2: Non-text Contrast',
      url: 'https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html',
    },
  ],
} satisfies ToolDefinition;
