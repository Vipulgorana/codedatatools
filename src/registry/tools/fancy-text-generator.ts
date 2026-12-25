import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'fancy-text-generator',
  slug: 'fancy-text-generator',
  name: 'Fancy Text Generator',
  icon: 'text_fields',
  shortDescription: 'Turn plain letters into bold, script, fraktur and other Unicode styles.',
  primaryCategory: 'text-tools',
  secondaryCategories: [],
  aliases: [
    'font generator',
    'fancy fonts',
    'cool text',
    'copy and paste fonts',
    'bold text generator',
    'unicode converter',
    'instagram fonts',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['case-converter', 'invisible-character', 'word-counter'],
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
  engine: { module: 'fancy-text', worker: 'never' },
  seo: {
    title: 'Fancy Text Generator – Copy and Paste Styles',
    description:
      'Type a text and copy it in bold, italic, script, fraktur, small capitals, upside down and more, made of Unicode characters.',
  },
  references: [
    {
      title: 'Unicode: Mathematical Alphanumeric Symbols chart',
      url: 'https://www.unicode.org/charts/PDF/U1D400.pdf',
    },
  ],
} satisfies ToolDefinition;
