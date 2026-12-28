import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'png-to-ico',
  slug: 'png-to-ico',
  name: 'PNG to ICO',
  icon: 'apps',
  shortDescription: 'Make a favicon.ico or a Windows icon from a PNG, JPEG or WebP image.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'ico converter',
    'favicon generator',
    'png to icon',
    'jpg to ico',
    'image to ico',
    'favicon.ico generator',
    'convert to ico',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: [
    'svg-to-png',
    'round-image-corners',
    'image-resizer',
    'image-converter',
    'make-background-transparent',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 50_000_000,
    softBytes: 50_000_000,
    workerThresholdBytes: 50_000_000,
    timeoutMs: 30000,
  },
  engine: { module: 'image-icon', worker: 'never' },
  seo: {
    title: 'PNG to ICO – Favicon and Windows Icon Maker',
    description:
      'Turn a PNG, JPEG or WebP picture into an ICO file with several sizes in one file: 16, 32 and 48 px for a website, up to 256 px for Windows.',
  },
  references: [
    {
      title: 'Microsoft, The format of icon resources',
      url: 'https://learn.microsoft.com/en-us/previous-versions/ms997538(v=msdn.10)',
    },
    {
      title: 'HTML Standard, Link type "icon"',
      url: 'https://html.spec.whatwg.org/multipage/links.html#rel-icon',
    },
  ],
} satisfies ToolDefinition;
