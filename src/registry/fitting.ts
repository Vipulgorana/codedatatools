/** Which tools the homepage offers for a kind of text or file (ADR-103). The best one comes first. */
import type { Kind } from '../lib/detect';
import { FILE_TOOLS, OWN_POLICY } from './open-in';
import type { Registry } from './types';

export const FITTING: Readonly<Record<Kind, readonly string[]>> = {
  json: [
    'json-formatter',
    'json-viewer',
    'json-to-csv',
    'json-diff',
    'json-to-typescript',
    'json-visualizer',
  ],
  lottie: ['lottie-viewer', 'json-viewer', 'json-formatter'],
  'broken-json': ['json-repair', 'json-validator', 'json-formatter'],
  'json-lines': ['jsonl-viewer', 'json-formatter'],
  xml: [
    'xml-formatter',
    'xml-viewer',
    'xml-to-json',
    'xml-to-csv',
    'xml-to-excel',
    'xml-validator',
  ],
  yaml: ['yaml-formatter', 'yaml-to-json', 'yaml-validator'],
  toml: ['toml-to-json'],
  csv: [
    'csv-viewer',
    'csv-to-json',
    'csv-to-excel',
    'chart-maker',
    'csv-to-markdown',
    'csv-to-sql',
    'csv-splitter',
  ],
  sql: ['sql-formatter', 'sql-minifier'],
  html: ['html-formatter', 'html-viewer', 'html-to-markdown'],
  css: ['css-formatter', 'css-minifier'],
  svg: ['svg-viewer', 'svg-to-png'],
  markdown: ['markdown-viewer', 'markdown-to-pdf', 'word-counter'],
  jwt: ['jwt-decoder'],
  base64: ['base64-decoder'],
  'base64-image': ['base64-to-image', 'base64-decoder'],
  'base64-pdf': ['base64-to-pdf'],
  url: ['url-decoder', 'url-encoder'],
  timestamp: ['unix-timestamp-converter'],
  uuid: ['uuid-decoder'],
  cron: ['cron-expression-parser'],
  curl: ['curl-converter'],
  color: ['color-converter'],
  text: [
    'word-counter',
    'text-diff',
    'case-converter',
    'remove-duplicate-lines',
    'text-to-pdf',
    'hash-generator',
  ],
  image: [
    'image-compressor',
    'image-resizer',
    'image-converter',
    'crop-image',
    'images-to-pdf',
    'remove-image-metadata',
    'image-color-picker',
    'meme-maker',
    'make-background-transparent',
    'add-border-to-image',
  ],
  gif: ['gif-compressor', 'image-converter'],
  heic: ['heic-to-jpg'],
  pdf: [
    'compress-pdf',
    'merge-pdf',
    'split-pdf',
    'organize-pdf',
    'pdf-to-jpg',
    'sign-pdf',
    'pdf-to-text',
  ],
  xlsx: ['excel-to-csv', 'chart-maker', 'excel-splitter', 'excel-to-xml'],
  video: [
    'video-to-gif',
    'compress-video',
    'trim-video',
    'resize-video',
    'mute-video',
    'extract-audio-from-video',
  ],
  audio: ['audio-cutter'],
};

export interface FittingTool {
  slug: string;
  name: string;
  /** Has a security policy of its own, so it opens as a normal page without the text. */
  empty?: true;
  /** Takes one file at a time. */
  single?: true;
}

export function fittingTools(registry: Registry): Record<Kind, FittingTool[]> {
  const find = (id: string): FittingTool[] => {
    const tool = registry.tools.find((t) => t.id === id && t.status === 'published');
    if (!tool) return [];
    return [
      {
        slug: tool.slug,
        name: tool.name,
        ...(OWN_POLICY.includes(id) ? { empty: true as const } : {}),
        ...(FILE_TOOLS[id]?.single ? { single: true as const } : {}),
      },
    ];
  };
  return Object.fromEntries(
    Object.entries(FITTING).map(([kind, ids]) => [kind, ids.flatMap(find)]),
  ) as Record<Kind, FittingTool[]>;
}
