/**
 * Which tools can take over a tool's result in place ("Open in", ADR-073). Derived from the formats
 * in `io`, so a new tool needs no entry here.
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

export function openTargets(registry: Registry, tool: ToolDefinition): OpenTarget[] {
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
