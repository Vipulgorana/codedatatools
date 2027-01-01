/**
 * Which tools can take over a tool's result in place ("Open in", ADR-073). Derived from the formats
 * in `io`, so a new text tool needs no entry here. Tools for files are listed in FILE_TOOLS.
 */
import { NO_ANALYTICS_TOOL_IDS } from '../analytics/config';
import type { OpenTarget } from '../workspace/handover';
import type { DataFormat, Registry, ToolDefinition } from './types';

/**
 * Tools whose page has its own security policy in public/_headers. A policy belongs to a page load,
 * so these pages can neither be entered nor left in place.
 */
/** Every page with a policy of its own in public/_headers. Mermaid Editor is ADR-091. */
export const OWN_POLICY: readonly string[] = [...NO_ANALYTICS_TOOL_IDS, 'mermaid-editor'];

/** Templates whose workspace can start with a given text. */
const TEMPLATES: readonly string[] = ['transform', 'tree', 'stats', 'compare'];

/** They check or repair a text; a result needs neither. The schema validator needs two texts. */
const POINTLESS: readonly string[] = [
  'json-validator',
  'json-schema-validator',
  'json-repair',
  'xml-validator',
  'yaml-validator',
];

/** Chart Maker draws these charts too, so one entry in the list is enough. */
const ONE_CHART: readonly string[] = ['pie-chart-maker', 'bar-graph-maker', 'line-graph-maker'];

const TEXT_DIFF = 'text-diff';

type FileKind = 'image' | 'pdf' | 'gif' | 'video' | 'audio';
interface FileTool {
  /** Files it can start with. Left out where opening a result makes no sense, such as Unlock PDF. */
  takes?: FileKind;
  /** Files it makes that another tool can use. */
  makes?: FileKind;
  /** Works on one file at a time. */
  single?: true;
}
const image: FileTool = { takes: 'image', makes: 'image' };
const pdf: FileTool = { takes: 'pdf', makes: 'pdf' };
const video: FileTool = { takes: 'video', makes: 'video', single: true };

/** `io` only says "binary" for files, so the kind stands here (ADR-102). */
export const FILE_TOOLS: Readonly<Record<string, FileTool>> = {
  'add-border-to-image': image,
  'black-and-white-image': image,
  'blur-image': { ...image, single: true },
  'change-image-dpi': image,
  'collage-maker': image,
  'crop-image': { ...image, single: true },
  'gif-compressor': { takes: 'gif', single: true },
  'gif-maker': { takes: 'image', makes: 'gif' },
  'heic-to-jpg': { makes: 'image' },
  'image-color-picker': { takes: 'image', single: true },
  'image-compressor': image,
  'image-converter': image,
  'image-resizer': image,
  'make-background-transparent': image,
  'meme-maker': image,
  'images-to-pdf': { takes: 'image', makes: 'pdf' },
  'merge-images': image,
  'passport-photo-maker': { ...image, single: true },
  'png-to-ico': { takes: 'image' },
  'remove-image-metadata': image,
  'rotate-image': image,
  'round-image-corners': image,
  'signature-maker': { makes: 'image' },
  'split-image': { ...image, single: true },
  'video-to-gif': { takes: 'video', makes: 'gif', single: true },
  'watermark-image': image,

  'add-page-numbers-to-pdf': pdf,
  'compress-pdf': pdf,
  'crop-pdf': { ...pdf, single: true },
  'edit-pdf-metadata': { ...pdf, single: true },
  'extract-images-from-pdf': { takes: 'pdf', makes: 'image' },
  'flatten-pdf': pdf,
  'merge-pdf': pdf,
  'organize-pdf': pdf,
  'pdf-pages-per-sheet': pdf,
  'pdf-to-jpg': { takes: 'pdf', makes: 'image' },
  'pdf-to-text': { takes: 'pdf' },
  // Its result has a password, which the next tool would ask for at once.
  'protect-pdf': { takes: 'pdf' },
  'redact-pdf': { ...pdf, single: true },
  'rotate-pdf': pdf,
  'sign-pdf': { ...pdf, single: true },
  'split-pdf': pdf,
  'unlock-pdf': { makes: 'pdf' },
  'watermark-pdf': pdf,

  'audio-cutter': { takes: 'audio', single: true },
  'compress-video': video,
  'extract-audio-from-video': { takes: 'video', makes: 'audio', single: true },
  'mute-video': video,
  'resize-video': video,
  'trim-video': video,
};

/** Related tools first, in their order, then the others by name. */
function fileTargets(registry: Registry, tool: ToolDefinition, kind: FileKind): OpenTarget[] {
  const rank = (t: ToolDefinition): number => {
    const related = tool.relatedToolIds.indexOf(t.id);
    return related < 0 ? 100 : related;
  };
  return registry.tools
    .filter((t) => t.status === 'published' && t.id !== tool.id && FILE_TOOLS[t.id]?.takes === kind)
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))
    .map(({ id, slug, name }) => ({
      slug,
      name,
      ...(FILE_TOOLS[id]?.single ? { single: true as const } : {}),
    }));
}

export function openTargets(registry: Registry, tool: ToolDefinition): OpenTarget[] {
  const made = FILE_TOOLS[tool.id]?.makes;
  if (made) return fileTargets(registry, tool, made);
  const formats: readonly DataFormat[] = tool.io.output.filter(
    (f) => f !== 'report' && f !== 'binary',
  );
  if (formats.length === 0 || tool.template !== 'transform' || OWN_POLICY.includes(tool.id))
    return [];
  const fits = (t: ToolDefinition): boolean =>
    t.status === 'published' &&
    t.id !== tool.id &&
    TEMPLATES.includes(t.template) &&
    !OWN_POLICY.includes(t.id) &&
    !POINTLESS.includes(t.id) &&
    !ONE_CHART.includes(t.id) &&
    t.io.input[0] !== 'binary' &&
    (t.id === TEXT_DIFF || t.io.input.some((f) => formats.includes(f)));
  const rank = (t: ToolDefinition): number => {
    if (t.id === TEXT_DIFF) return 1000; // fits everything, so it comes last
    const related = tool.relatedToolIds.indexOf(t.id);
    return related < 0 ? 100 : related;
  };
  return registry.tools
    .filter(fits)
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))
    .map(({ slug, name }) => ({ slug, name }));
}
