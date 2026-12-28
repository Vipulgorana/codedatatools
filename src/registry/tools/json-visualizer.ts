import type { ToolDefinition } from '../types';

export default {
  id: 'json-visualizer',
  slug: 'json-visualizer',
  name: 'JSON Visualizer',
  icon: 'schema',
  shortDescription:
    'See JSON, YAML, XML or CSV as connected boxes, search them and save the diagram.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: [
    'json graph',
    'json diagram',
    'json to graph',
    'json tree diagram',
    'visualize json',
    'json crack alternative',
    'yaml visualizer',
    'xml visualizer',
  ],
  template: 'transform',
  io: { input: ['json', 'yaml', 'xml', 'csv'], output: ['svg'] },
  relatedToolIds: [
    'json-viewer',
    'json-formatter',
    'jsonpath-tester',
    'json-schema-generator',
    'mermaid-editor',
    'jsonl-viewer',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-27',
  privacy: 'local',
  limits: {
    hardBytes: 5 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 60000,
  },
  engine: { module: 'json-graph', worker: 'threshold' },
  seo: {
    title: 'JSON Visualizer – JSON as a Diagram You Can Save',
    description:
      'Paste JSON, YAML, XML or CSV and see it as connected boxes. Search it, open and close branches, and save the diagram as PNG or SVG.',
  },
  references: [
    {
      title: 'RFC 8259, The JavaScript Object Notation (JSON) Data Interchange Format',
      url: 'https://datatracker.ietf.org/doc/html/rfc8259',
    },
    {
      title: 'RFC 9535, JSONPath: Query Expressions for JSON',
      url: 'https://datatracker.ietf.org/doc/html/rfc9535',
    },
  ],
} satisfies ToolDefinition;
