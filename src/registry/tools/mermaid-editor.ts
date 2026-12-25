import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'mermaid-editor',
  slug: 'mermaid-editor',
  name: 'Mermaid Editor',
  icon: 'account_tree',
  shortDescription: 'Write Mermaid text, see the diagram and save it as PNG or SVG.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: [
    'mermaid live editor',
    'mermaid diagram',
    'flowchart from text',
    'sequence diagram online',
    'mermaid to png',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['markdown-viewer', 'markdown-to-pdf', 'svg-to-png'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 20000,
    softBytes: 20000,
    workerThresholdBytes: 20000,
    timeoutMs: 5000,
  },
  engine: { module: 'mermaid-source', worker: 'never' },
  seo: {
    title: 'Mermaid Editor – Diagrams From Text, PNG and SVG',
    description:
      'Type Mermaid code and watch the flowchart, sequence, class or Gantt diagram appear. Download it as PNG or SVG. Drawn in your browser.',
  },
  references: [{ title: 'Mermaid documentation', url: 'https://mermaid.js.org/' }],
} satisfies ToolDefinition;
