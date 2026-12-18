import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Deferred per ADR-042 / RISKS.md D13 pending founder sign-off on
// a browser-compatible dependency (no engine, SEO, or references; excluded from dev/prod routes).
export default {
  id: 'html-minifier',
  slug: 'html-minifier',
  name: 'HTML Minifier',
  icon: 'compress',
  shortDescription: 'Reduce the size of HTML markup.',
  primaryCategory: 'html-tools',
  secondaryCategories: [],
  aliases: ['compress html'],
  template: 'transform',
  io: { input: ['html'], output: ['html'] },
  relatedToolIds: ['html-formatter', 'css-minifier'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
