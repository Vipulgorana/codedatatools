import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'px-to-rem',
  slug: 'px-to-rem',
  name: 'PX to REM Converter',
  icon: 'swap_horiz',
  shortDescription: 'Convert pixels to rem and back, for one size or a whole type scale.',
  primaryCategory: 'css-tools',
  secondaryCategories: [],
  aliases: ['pixel to rem', 'rem to px', 'px to em', 'px to rem calculator', 'pt to px'],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['color-converter', 'css-formatter', 'css-minifier', 'number-base-converter'],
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
  engine: { module: 'px-rem', worker: 'never' },
  seo: {
    title: 'PX to REM Converter – and REM to PX',
    description:
      'Convert px to rem, or rem, em, pt and % to px. Set your own root font size and paste a whole list of sizes to convert them at once.',
  },
  references: [
    {
      title: 'CSS Values and Units Level 4: Font-relative lengths',
      url: 'https://www.w3.org/TR/css-values-4/#font-relative-lengths',
    },
    {
      title: 'WCAG 2.2: Resize Text',
      url: 'https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html',
    },
  ],
} satisfies ToolDefinition;
