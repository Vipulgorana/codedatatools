import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'keyboard-tester',
  slug: 'keyboard-tester',
  name: 'Keyboard Tester',
  icon: 'grid_on',
  shortDescription: 'Press keys to see which ones your keyboard reports, with their codes.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: ['key tester', 'keyboard test', 'keyboard checker', 'keycode finder'],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['regex-tester', 'ascii-table', 'morse-code-translator'],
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
  engine: { module: 'keyboard-keys', worker: 'never' },
  seo: {
    title: 'Keyboard Tester – Check Every Key Online',
    description:
      'Press each key and watch it light up. See the key, code and key number your browser reports.',
  },
  references: [
    {
      title: 'W3C: UI Events KeyboardEvent code values',
      url: 'https://www.w3.org/TR/uievents-code/',
    },
  ],
} satisfies ToolDefinition;
