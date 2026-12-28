import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Decision: ADR-059.
export default {
  id: 'color-converter',
  slug: 'color-converter',
  name: 'Color Converter',
  icon: 'colorize',
  shortDescription: 'Convert a color between HEX, RGB, HSL and OKLCH, and check its contrast.',
  primaryCategory: 'css-tools',
  secondaryCategories: [],
  aliases: [
    'hex to rgb',
    'hex to rgba',
    'rgb to hex',
    'hex to hsl',
    'rgba color picker',
    'oklch converter',
    'contrast checker',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: [
    'css-formatter',
    'css-minifier',
    'svg-viewer',
    'image-color-picker',
    'number-base-converter',
    'color-palette-generator',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 200,
    softBytes: 200,
    workerThresholdBytes: 200,
    timeoutMs: 10000,
  },
  engine: { module: 'color', worker: 'never' },
  seo: {
    title: 'Color Converter – HEX to RGB, RGBA, HSL and OKLCH',
    description:
      'Type or pick a color and copy it as HEX, RGB, RGBA, HSL or OKLCH, with its alpha value. The WCAG contrast ratio against any background is shown too.',
  },
  references: [
    { title: 'W3C, CSS Color Module Level 4', url: 'https://www.w3.org/TR/css-color-4/' },
    {
      title: 'WCAG 2.2, Contrast (Minimum)',
      url: 'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html',
    },
    { title: 'Björn Ottosson, OKLab', url: 'https://bottosson.github.io/posts/oklab/' },
  ],
} satisfies ToolDefinition;
