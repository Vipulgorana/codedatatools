import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'passport-photo-maker',
  slug: 'passport-photo-maker',
  name: 'Passport Photo Maker',
  icon: 'image',
  shortDescription: 'Crop a photo to passport size and make a 6 × 4 inch print sheet.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'passport size photo maker',
    'passport photo online',
    'visa photo maker',
    '2x2 photo',
    '35x45 photo',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['crop-image', 'change-image-dpi', 'image-resizer'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 50000000,
    softBytes: 50000000,
    workerThresholdBytes: 50000000,
    timeoutMs: 5000,
  },
  engine: { module: 'passport-photo', worker: 'never' },
  seo: {
    title: 'Passport Photo Maker – 35×45 mm and 2×2 Inch',
    description:
      'Frame your face, download a 35×45 mm or 2×2 inch photo at 300 DPI, or a 6×4 inch sheet with several copies to print.',
  },
  references: [
    {
      title: 'ICAO Doc 9303: travel documents',
      url: 'https://www.icao.int/publications/pages/publication.aspx?docnum=9303',
    },
    { title: 'HTML Standard: Canvas', url: 'https://html.spec.whatwg.org/multipage/canvas.html' },
  ],
} satisfies ToolDefinition;
