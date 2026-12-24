import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'image-color-picker',
  slug: 'image-color-picker',
  name: 'Image Color Picker',
  icon: 'colorize',
  shortDescription: 'Click a place in an image to get its color as HEX, RGB, HSL and OKLCH.',
  primaryCategory: 'image-tools',
  secondaryCategories: ['css-tools'],
  aliases: [
    'color picker from image',
    'get color from image',
    'hex code from image',
    'eyedropper tool',
    'image color finder',
    'image palette',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['text'] },
  relatedToolIds: ['color-converter', 'image-resizer', 'image-converter', 'svg-viewer'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-24',
  privacy: 'local',
  limits: {
    hardBytes: 50_000_000,
    softBytes: 50_000_000,
    workerThresholdBytes: 50_000_000,
    timeoutMs: 30000,
  },
  engine: { module: 'image-colors', worker: 'never' },
  seo: {
    title: 'Image Color Picker – HEX and RGB From a Photo',
    description:
      'Open or paste an image and click to read a color as HEX, RGB, HSL or OKLCH. A magnifier shows single pixels, and the main colors are listed for you.',
  },
  references: [
    {
      title: 'HTML Standard — getImageData()',
      url: 'https://html.spec.whatwg.org/multipage/canvas.html#dom-context-2d-getimagedata-dev',
    },
    { title: 'W3C — CSS Color Module Level 4', url: 'https://www.w3.org/TR/css-color-4/' },
  ],
} satisfies ToolDefinition;
