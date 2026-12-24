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
      'Utilities for JavaScript Object Notation (RFC 8259): formatting, minifying, validating, querying, comparing and converting JSON documents.',
    shortDescription: 'Format, minify, validate, compare and convert JSON data.',
    seo: {
      title: 'JSON Tools: Format, Validate and Convert',
      description:
        'Format, validate, repair, compare and view JSON, or convert it to and from CSV, XML and YAML. Syntax errors are shown with their line and column.',
    },
    // Headings retrieved from Stitch screen 6; membership limited to the launch catalogue.
    taskGroups: [
      { heading: 'Format and Optimize', toolIds: ['json-minifier', 'json-formatter'] },
      {
        heading: 'Validate and Repair',
        toolIds: ['json-validator', 'json-schema-validator', 'json-repair'],
      },
      {
        heading: 'View, Edit and Compare',
        toolIds: ['json-viewer', 'jsonpath-tester', 'json-diff'],
      },
      {
        heading: 'Convert JSON',
        toolIds: [
          'json-to-csv',
          'csv-to-json',
          'json-to-xml',
          'json-to-yaml',
          'json-to-typescript',
          'json-schema-generator',
          'xml-to-json',
          'yaml-to-json',
        ],
      },
      { heading: 'Generate and Encode', toolIds: ['json-escape', 'json-unescape'] },
    ],
  },
  {
    id: 'csv-tools',
    name: 'CSV and Excel Tools',
    icon: 'csv',
    intro:
      'Utilities for moving tables between CSV, Excel workbooks and JSON. Leading zeros, long IDs and dates come out as they went in.',
    shortDescription: 'Convert tables between CSV, Excel and JSON.',
    seo: {
      title: 'CSV and Excel Tools: Convert Tables',
      description:
        'Turn CSV into an Excel workbook, save a sheet as CSV, or convert rows to JSON and back. ZIP codes and long IDs keep every digit.',
    },
  },
  {
    id: 'xml-tools',
    name: 'XML Tools',
    icon: 'code',
    intro:
      'Utilities for XML 1.0 documents: formatting, minifying, viewing them as a tree, checking well-formedness and converting between XML and JSON.',
    shortDescription: 'Format, minify, view, check and convert XML documents.',
    seo: {
      title: 'XML Tools: Format, View and Validate',
      description:
        'Format, minify and view XML, find the first syntax error by line and column, or convert between XML and JSON. Files are read in your browser.',
    },
  },
  {
    id: 'sql-tools',
    name: 'SQL Tools',
    icon: 'database',
    intro: 'Utilities for formatting and compacting SQL queries across common database dialects.',
    shortDescription: 'Format and minify SQL queries.',
    seo: {
      title: 'SQL Tools: Format and Minify Queries',
      description:
        'Lay out a long SQL query so you can read it, or put it on one line. For SQL Server, PostgreSQL, MySQL and standard SQL. Queries are never run.',
    },
  },
  {
    id: 'encoding-tools',
    name: 'Encoding Tools',
    icon: 'swap_horiz',
    intro:
      'Utilities for converting text and images to and from Base64 (RFC 4648), for percent-encoding (RFC 3986), binary and hex, and for inspecting JSON Web Tokens without verifying them.',
    shortDescription: 'Convert Base64, URLs, binary and hex, and decode JWTs.',
    seo: {
      title: 'Encoding Tools: Base64, URL, Hex and JWT',
      description:
        'Encode and decode Base64, URLs, binary and hex, turn images into data URIs and back, and read the claims in a JWT. Text is handled as UTF-8.',
    },
  },
  {
    id: 'html-tools',
    name: 'HTML Tools',
    icon: 'web',
    intro:
      'Utilities for formatting HTML markup, previewing pages, viewing SVG drawings or saving them as PNG, turning Markdown into HTML and converting characters to and from HTML entities.',
    shortDescription: 'Format and preview HTML, view Markdown and SVG, convert HTML entities.',
    seo: {
      title: 'HTML Tools: Viewer, Formatter and Entities',
      description:
        'Preview HTML with its scripts blocked, view SVG files or save them as PNG, indent markup, turn Markdown into HTML, and convert characters to and from entities.',
    },
  },
  {
    id: 'css-tools',
    name: 'CSS Tools',
    icon: 'palette',
    intro:
      'Utilities for formatting and minifying CSS stylesheets, and for converting colors between HEX, RGB, HSL and OKLCH.',
    shortDescription: 'Format and minify CSS, and convert colors.',
    seo: {
      title: 'CSS Tools: Format, Minify, Convert Colors',
      description:
        'Make a minified stylesheet readable again, remove comments and spaces for a smaller file, or convert a color to HEX, RGB, HSL or OKLCH.',
    },
  },
  {
    id: 'image-tools',
    name: 'Image Tools',
    icon: 'image',
    intro:
      'Utilities for converting, compressing and resizing JPEG, PNG and WebP images, for putting them into a PDF, and for reading colors from them. The images are processed on your device.',
    shortDescription: 'Convert, compress and resize images, and pick colors from them.',
    seo: {
      title: 'Image Tools: Convert, Compress, Resize',
      description:
        'Convert images between JPEG, PNG and WebP, get a file under a size limit, resize for a website or read a color. Images are not uploaded.',
    },
  },
  {
    id: 'generator-tools',
    name: 'Generators',
    icon: 'casino',
    intro:
      'Generators for QR codes, for UUIDs, passwords and random strings, which use the browser’s cryptographically secure random number generator, and for Lorem Ipsum placeholder text.',
    shortDescription: 'Generate QR codes, UUIDs, passwords, random strings and placeholder text.',
    seo: {
      title: 'Generators: QR Codes, UUIDs, Passwords',
      description:
        'Make a QR code, generate v4 and v7 UUIDs, passwords and random strings from your browser’s random source, or fill a page with Lorem Ipsum text.',
    },
  },
  {
    id: 'text-tools',
    name: 'Text Tools',
    icon: 'text_fields',
    intro:
      'Utilities for changing text case, counting words and characters, comparing two texts, and removing duplicate lines from a list.',
    shortDescription: 'Convert case, count words, compare text and clean up lists.',
    seo: {
      title: 'Text Tools: Word Count, Case and Diff',
      description:
        'Count words and characters, change names to camelCase or snake_case, compare two texts, remove duplicate lines, and preview Markdown.',
    },
  },
  {
    id: 'yaml-tools',
    name: 'YAML Tools',
    icon: 'tune',
    intro:
      'Utilities for checking and formatting YAML documents and converting between YAML and JSON.',
    shortDescription: 'Check and format YAML, and convert between YAML and JSON.',
    seo: {
      title: 'YAML Tools: Validate, Format, Convert',
      description:
        'Check YAML for syntax errors by line, format it, convert it to JSON to see how each value is read, or turn JSON into YAML.',
    },
  },
  {
    id: 'developer-tools',
    name: 'Developer Utilities',
    icon: 'terminal',
    intro:
      'Utilities for testing JavaScript regular expressions, converting Unix timestamps and number bases, explaining cron schedules, turning curl commands into code, and working out subnets, file permissions and hashes.',
    shortDescription:
      'Test regular expressions, convert timestamps and curl commands, calculate subnets and hashes.',
    seo: {
      title: 'Developer Utilities: Regex, Cron, Epoch Time',
      description:
        'Test a regular expression, convert Unix timestamps and number bases, turn curl into code, and work out a cron schedule, a subnet or a chmod number.',
    },
  },
] as const satisfies readonly CategoryDefinition[];

export type CategoryId = (typeof categories)[number]['id'];
