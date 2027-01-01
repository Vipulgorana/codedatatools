import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'signature-maker',
  slug: 'signature-maker',
  name: 'Signature Maker',
  icon: 'draw',
  shortDescription: 'Draw your signature or lift it from a photo, and save a see-through PNG.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'signature generator',
    'draw signature online',
    'transparent signature png',
    'e signature image',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['sign-pdf', 'image-resizer', 'crop-image', 'make-background-transparent'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-28',
  privacy: 'local',
  limits: {
    hardBytes: 30000000,
    softBytes: 30000000,
    workerThresholdBytes: 30000000,
    timeoutMs: 5000,
  },
  engine: { module: 'signature', worker: 'never' },
  seo: {
    title: 'Signature Maker – Draw or Scan a Transparent PNG',
    description:
      'Sign with a finger or mouse, or use a photo of your signature on paper, and download it as a PNG with a transparent background.',
  },
  references: [
    { title: 'HTML Standard: Canvas', url: 'https://html.spec.whatwg.org/multipage/canvas.html' },
  ],
} satisfies ToolDefinition;
