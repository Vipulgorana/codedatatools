import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'chmod-calculator',
  slug: 'chmod-calculator',
  name: 'Chmod Calculator',
  icon: 'admin_panel_settings',
  shortDescription:
    'Tick the permissions you want and get the chmod number, or read one you found.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: [
    'chmod',
    'file permissions calculator',
    'linux permissions',
    'unix permissions',
    'octal permissions',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['number-base-converter', 'subnet-calculator', 'cron-expression-parser'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 200,
    softBytes: 200,
    workerThresholdBytes: 200,
    timeoutMs: 10000,
  },
  engine: { module: 'chmod', worker: 'never' },
  seo: {
    title: 'Chmod Calculator – Numbers, Letters and Umask',
    description:
      'Turn file permissions into a chmod number and back. Enter 755, rwxr-xr-x or u=rwx,go=rx, or tick the boxes, and copy the command.',
  },
  references: [
    {
      title: 'Linux manual page — chmod(1)',
      url: 'https://man7.org/linux/man-pages/man1/chmod.1.html',
    },
    {
      title: 'POSIX.1-2024 — chmod',
      url: 'https://pubs.opengroup.org/onlinepubs/9799919799/utilities/chmod.html',
    },
  ],
} satisfies ToolDefinition;
