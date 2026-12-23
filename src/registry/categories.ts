import type { CategoryDefinition } from './types';

/**
 * Category registry. Slugs FINAL (ADR-019, founder-approved in Prompt 08; URL = /<id>).
 * Order here is display order. A category gets a public route only
 * when it has at least one published member (src/registry/routes.ts).
 */
export const categories = [
  {
    id: 'json-tools',
    name: 'JSON Tools',
    icon: 'data_object',
    intro:
      'Utilities for JavaScript Object Notation (RFC 8259): formatting, minifying, validating, comparing and converting JSON documents.',
    shortDescription: 'Format, minify, validate, compare and convert JSON data.',
    // Headings retrieved from Stitch screen 6; membership limited to the launch catalogue.
    taskGroups: [
      { heading: 'Format and Optimize', toolIds: ['json-minifier', 'json-formatter'] },
      {
        heading: 'Validate and Repair',
        toolIds: ['json-validator', 'json-schema-validator', 'json-repair'],
      },
      { heading: 'View, Edit and Compare', toolIds: ['json-viewer', 'json-diff'] },
      {
        heading: 'Convert JSON',
        toolIds: [
          'json-to-csv',
          'csv-to-json',
          'json-to-xml',
          'json-to-yaml',
          'json-to-typescript',
          'xml-to-json',
          'yaml-to-json',
        ],
      },
      { heading: 'Generate and Encode', toolIds: ['json-escape', 'json-unescape'] },
    ],
  },
  {
    id: 'xml-tools',
    name: 'XML Tools',
    icon: 'code',
    intro:
      'Utilities for XML 1.0 documents: formatting, minifying, viewing them as a tree, checking well-formedness and converting between XML and JSON.',
    shortDescription: 'Format, minify, view, check and convert XML documents.',
  },
  {
    id: 'sql-tools',
    name: 'SQL Tools',
    icon: 'database',
    intro: 'Utilities for formatting and compacting SQL queries across common database dialects.',
    shortDescription: 'Format and minify SQL queries.',
  },
  {
    id: 'encoding-tools',
    name: 'Encoding Tools',
    icon: 'swap_horiz',
    intro:
      'Utilities for converting text and images to and from Base64 (RFC 4648), for percent-encoding (RFC 3986), binary and hex, and for inspecting JSON Web Tokens without verifying them.',
    shortDescription: 'Convert Base64, URLs, binary and hex, and decode JWTs.',
  },
  {
    id: 'html-tools',
    name: 'HTML Tools',
    icon: 'html',
    intro:
      'Utilities for formatting HTML markup, previewing pages and SVG drawings, turning Markdown into HTML and converting characters to and from HTML entities.',
    shortDescription: 'Format and preview HTML, view Markdown and SVG, convert HTML entities.',
  },
  {
    id: 'css-tools',
    name: 'CSS Tools',
    icon: 'css',
    intro: 'Utilities for formatting and minifying CSS stylesheets.',
    shortDescription: 'Format and minify CSS.',
  },
  {
    id: 'generator-tools',
    name: 'Generators',
    icon: 'casino',
    intro:
      'Generators for UUIDs, passwords and random strings that use the browser’s cryptographically secure random number generator.',
    shortDescription: 'Generate UUIDs, passwords and random strings in your browser.',
  },
  {
    id: 'text-tools',
    name: 'Text Tools',
    icon: 'text_fields',
    intro:
      'Utilities for changing text case, counting words and characters, and comparing two texts.',
    shortDescription: 'Convert case, count words and compare text.',
  },
  {
    id: 'yaml-tools',
    name: 'YAML Tools',
    icon: 'tune',
    intro: 'Utilities for formatting YAML documents and converting between YAML and JSON.',
    shortDescription: 'Format YAML and convert between YAML and JSON.',
  },
  {
    id: 'developer-tools',
    name: 'Developer Utilities',
    icon: 'terminal',
    intro:
      'Utilities for testing JavaScript regular expressions, converting Unix timestamps and number bases, explaining cron schedules and calculating hashes.',
    shortDescription:
      'Test regular expressions, convert timestamps and number bases, parse cron and hash files.',
  },
] as const satisfies readonly CategoryDefinition[];

export type CategoryId = (typeof categories)[number]['id'];
