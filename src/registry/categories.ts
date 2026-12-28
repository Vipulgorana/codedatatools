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
    intro: 'Read it, fix it, compare it or turn it into something else.',
    shortDescription: 'Format, minify, validate, compare and convert JSON data.',
    seo: {
      title: 'JSON Tools: Format, Validate and Convert',
      description:
        'Format, validate, repair, compare and view JSON, or convert it to and from CSV, XML and YAML. Syntax errors are shown with their line and column.',
    },
    // Headings retrieved from Stitch screen 6; membership limited to the launch catalogue.
    taskGroups: [
      { heading: 'Format and optimize', toolIds: ['json-minifier', 'json-formatter'] },
      {
        heading: 'Validate and repair',
        toolIds: ['json-validator', 'json-schema-validator', 'json-repair'],
      },
      {
        heading: 'View, edit and compare',
        toolIds: [
          'json-viewer',
          'lottie-viewer',
          'json-visualizer',
          'jsonl-viewer',
          'jsonpath-tester',
          'json-diff',
        ],
      },
      {
        heading: 'Convert JSON',
        toolIds: [
          'json-to-csv',
          'json-to-excel',
          'csv-to-json',
          'json-to-xml',
          'json-to-yaml',
          'json-to-toml',
          'xml-to-json',
          'yaml-to-json',
          'toml-to-json',
        ],
      },
      {
        heading: 'Turn into code',
        toolIds: [
          'json-to-typescript',
          'json-to-csharp',
          'json-to-java',
          'json-to-python',
          'json-to-go',
          'json-to-kotlin',
          'json-to-dart',
          'json-to-rust',
          'json-schema-generator',
        ],
      },
      {
        heading: 'Generate and encode',
        toolIds: ['mock-data-generator', 'json-escape', 'json-unescape'],
      },
    ],
  },
  {
    id: 'csv-tools',
    name: 'CSV and Excel Tools',
    icon: 'csv',
    intro:
      'Move a table between CSV, Excel and JSON without losing a leading zero or the end of a long ID.',
    shortDescription: 'Convert tables between CSV, Excel and JSON.',
    seo: {
      title: 'CSV and Excel Tools: Convert Tables',
      description:
        'Turn CSV into an Excel workbook, save a sheet as CSV, or convert rows to JSON and back. ZIP codes and long IDs keep every digit.',
    },
  },
  {
    id: 'chart-tools',
    name: 'Chart Tools',
    icon: 'bar_chart',
    intro:
      'Paste a table and get a chart you can put into a report, a slide or a web page. Every picture can be saved as PNG or SVG.',
    shortDescription: 'Make charts, Venn diagrams and word clouds from your own data.',
    seo: {
      title: 'Chart Tools: Make Charts and Diagrams',
      description:
        'Turn CSV, Excel, JSON or pasted cells into bar, line, pie and scatter charts, draw Venn diagrams and word clouds, and save them as PNG or SVG.',
    },
  },
  {
    id: 'xml-tools',
    name: 'XML Tools',
    icon: 'code',
    intro:
      'Make XML readable, find the line with the error, look up an XPath, or change XML into JSON and back.',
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
    intro:
      'For the query you copied out of a log, and for the one that has to fit on a single line. Works with PostgreSQL, MySQL and SQL Server.',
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
      'Turn Base64, percent-encoding, hex and binary back into something you can read, or the other way round. You can also look inside a JWT.',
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
      'Tidy up markup, see how a page, an SVG or a Markdown file looks, and escape characters that would break a page.',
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
      'Read a minified stylesheet, shrink a finished one, or convert a color between HEX, RGB, HSL and OKLCH.',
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
      'Convert, shrink, crop and turn pictures, hide parts, join or split them, make GIFs and icons. Your pictures stay on your device.',
    shortDescription: 'Convert, compress, crop, blur, join and mark images, and make GIFs.',
    seo: {
      title: 'Image Tools: Convert, Compress, Resize',
      description:
        'Convert images between JPEG, PNG and WebP, get a file under a size limit, resize for a website or read a color. Images are not uploaded.',
    },
  },
  {
    id: 'pdf-tools',
    name: 'PDF Tools',
    icon: 'picture_as_pdf',
    intro:
      'Join two files, pull out one page, get under an upload limit, or lock a PDF before you send it. The files are opened on your device.',
    shortDescription: 'Merge, split, compress, number, mark, convert and protect PDF files.',
    seo: {
      title: 'PDF Tools: Merge, Split, Compress',
      description:
        'Merge or split PDF files, move and turn pages, get a PDF under a size limit, save pages as JPG, or add and remove a password. No upload.',
    },
  },
  {
    id: 'video-tools',
    name: 'Video Tools',
    icon: 'play_arrow',
    intro:
      'Get a video under a size limit, cut out the part you need, or save only its sound. The file stays on your device.',
    shortDescription: 'Compress, trim, resize and mute videos, and cut audio.',
    seo: {
      title: 'Video Tools: Compress, Trim, Resize',
      description:
        'Compress a video to a size in MB, trim or resize it, take the sound out or save it as WAV, and turn a clip into a GIF. Nothing is uploaded.',
    },
  },
  {
    id: 'generator-tools',
    name: 'Generators',
    icon: 'casino',
    intro:
      "QR codes, random values for passwords, keys and test data, and placeholder text for an empty layout. The random numbers come from your browser's secure generator.",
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
      'Count words, change the case of names, find what changed between two texts, or get rid of duplicate lines and characters you can’t see.',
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
      'Find out why a YAML file is refused, clean up its indentation, or convert it to JSON and back.',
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
      "Try out a regular expression, read a cron line or a Unix timestamp, turn a curl command into code, work out a subnet, or check a file's hash.",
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
