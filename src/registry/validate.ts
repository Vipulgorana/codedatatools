/**
 * Registry validation (docs/ARCHITECTURE.md §4.2). Pure: filesystem facts are injected so the
 * same rules run in unit tests (fixtures), `pnpm check:registry` and at build time.
 */
import type { Registry, ToolDefinition } from './types';

export interface ValidationEnv {
  /** Top-level paths that tools/categories must not take (static pages, assets, files). */
  reservedSlugs: ReadonlySet<string>;
  hasContent: (toolId: string) => boolean;
  hasEngine: (module: string) => boolean;
  hasWorker: (module: string) => boolean;
  /** At least one *.test.ts next to the engine (functional acceptance tests). */
  hasEngineTests: (module: string) => boolean;
}

export interface ValidationResult {
  errors: string[];
  warnings: string[];
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const STATUSES = new Set(['draft', 'published']);
const PRIVACY = new Set(['local']);
const WORKERS = new Set(['never', 'threshold', 'always']);

/** Paths always reserved regardless of src/pages contents. */
export const BASE_RESERVED = [
  'index',
  'tools',
  'guides',
  'about',
  'contact',
  'privacy',
  'terms',
  'licenses',
  'cookies',
  'changelog',
  'request-tool',
  'report-bug',
  '404',
  'dev',
  'brand',
  'fonts',
  '_astro',
  'sitemap',
  'robots',
  'search-index',
] as const;

function duplicates(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const v of values) (seen.has(v) ? dup : seen).add(v);
  return [...dup];
}

export function validateRegistry(reg: Registry, env: ValidationEnv): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const toolIds = new Set(reg.tools.map((t) => t.id));
  const categoryIds = new Set(reg.categories.map((c) => c.id));
  const byId = new Map(reg.tools.map((t) => [t.id, t]));

  // --- identity & URL space ---------------------------------------------------------------
  for (const d of duplicates(reg.tools.map((t) => t.id))) errors.push(`duplicate tool id "${d}"`);
  for (const d of duplicates(reg.categories.map((c) => c.id)))
    errors.push(`duplicate category id "${d}"`);

  // Every URL segment (current + retired slugs) must be unique across tools, categories, reserved.
  const owners = new Map<string, string[]>();
  const claim = (slug: string, owner: string) =>
    owners.set(slug, [...(owners.get(slug) ?? []), owner]);
  for (const t of reg.tools) {
    claim(t.slug, `tool "${t.id}"`);
    for (const p of t.previousSlugs ?? []) claim(p, `tool "${t.id}" (previous slug)`);
  }
  for (const c of reg.categories) claim(c.id, `category "${c.id}"`);
  for (const [slug, who] of owners) {
    if (who.length > 1) errors.push(`URL /${slug} claimed by ${who.join(' and ')}`);
    if (env.reservedSlugs.has(slug)) errors.push(`URL /${slug} (${who.join(', ')}) is reserved`);
    if (!SLUG.test(slug)) errors.push(`invalid slug "${slug}" (${who.join(', ')})`);
  }

  // --- categories -------------------------------------------------------------------------
  for (const c of reg.categories) {
    if (!c.name.trim()) errors.push(`category "${c.id}" has no name`);
    if (!c.taskGroups) continue;
    const grouped = c.taskGroups.flatMap((g) => g.toolIds);
    for (const d of duplicates(grouped))
      errors.push(`category "${c.id}": "${d}" in several task groups`);
    for (const id of grouped) {
      const tool = byId.get(id);
      if (!tool) errors.push(`category "${c.id}": task group references unknown tool "${id}"`);
      else if (tool.primaryCategory !== c.id && !tool.secondaryCategories.includes(c.id))
        errors.push(`category "${c.id}": task group lists "${id}", which is not a member`);
    }
    for (const t of reg.tools)
      if (t.status === 'published' && t.primaryCategory === c.id && !grouped.includes(t.id))
        errors.push(`category "${c.id}": published tool "${t.id}" missing from task groups`);
  }

  // --- tools --------------------------------------------------------------------------------
  const nameOwner = new Map(reg.tools.map((t) => [t.name.toLowerCase(), t.id]));
  const aliasOwner = new Map<string, string>();
  for (const t of reg.tools) errors.push(...validateTool(t, { toolIds, categoryIds, byId, env }));
  for (const t of reg.tools) {
    for (const alias of t.aliases) {
      const key = alias.toLowerCase();
      const named = nameOwner.get(key);
      if (named && named !== t.id)
        errors.push(`tool "${t.id}": alias "${alias}" is the name of "${named}"`);
      const prev = aliasOwner.get(key);
      if (prev && prev !== t.id) warnings.push(`alias "${alias}" used by "${prev}" and "${t.id}"`);
      aliasOwner.set(key, t.id);
    }
    if (t.status === 'published') {
      const relatedPublished = t.relatedToolIds.filter(
        (id) => byId.get(id)?.status === 'published',
      );
      if (relatedPublished.length < 3)
        warnings.push(
          `published tool "${t.id}" has ${relatedPublished.length} published related tools (<3)`,
        );
    }
  }

  return { errors, warnings };
}

function validateTool(
  t: ToolDefinition,
  ctx: {
    toolIds: Set<string>;
    categoryIds: Set<string>;
    byId: Map<string, ToolDefinition>;
    env: ValidationEnv;
  },
): string[] {
  const e: string[] = [];
  const at = `tool "${t.id}"`;
  if (!SLUG.test(t.id)) e.push(`${at}: invalid id`);
  if (!STATUSES.has(t.status)) e.push(`${at}: invalid status "${String(t.status)}"`);
  if (!PRIVACY.has(t.privacy)) e.push(`${at}: invalid privacy class "${String(t.privacy)}"`);
  if (!t.name.trim()) e.push(`${at}: empty name`);
  if (!t.shortDescription.trim()) e.push(`${at}: empty shortDescription`);
  if (t.io.output.length === 0) e.push(`${at}: no output formats`);

  if (!ctx.categoryIds.has(t.primaryCategory))
    e.push(`${at}: unknown primary category "${t.primaryCategory}"`);
  for (const c of t.secondaryCategories) {
    if (!ctx.categoryIds.has(c)) e.push(`${at}: unknown secondary category "${c}"`);
    if (c === t.primaryCategory) e.push(`${at}: secondary category repeats primary "${c}"`);
  }
  for (const d of duplicates(t.secondaryCategories))
    e.push(`${at}: duplicate secondary category "${d}"`);

  for (const r of t.relatedToolIds) {
    if (r === t.id) e.push(`${at}: lists itself as related`);
    else if (!ctx.toolIds.has(r)) e.push(`${at}: unknown related tool "${r}"`);
  }
  for (const d of duplicates(t.relatedToolIds)) e.push(`${at}: duplicate related tool "${d}"`);

  if (t.engine) {
    if (!SLUG.test(t.engine.module)) e.push(`${at}: invalid engine module "${t.engine.module}"`);
    if (!WORKERS.has(t.engine.worker))
      e.push(`${at}: invalid worker mode "${String(t.engine.worker)}"`);
  }
  for (const ref of t.references) {
    if (!/^https:\/\//.test(ref.url))
      e.push(`${at}: reference "${ref.title}" must be an https URL`);
  }

  if (t.status === 'published') {
    if (!t.engine) e.push(`${at}: published without an engine binding`);
    else {
      if (!ctx.env.hasEngine(t.engine.module))
        e.push(`${at}: engine src/engines/${t.engine.module}/index.ts not found`);
      if (!ctx.env.hasEngineTests(t.engine.module))
        e.push(`${at}: engine src/engines/${t.engine.module}/ has no *.test.ts acceptance tests`);
      if (t.engine.worker !== 'never' && !ctx.env.hasWorker(t.engine.module))
        e.push(`${at}: worker src/engines/${t.engine.module}/worker.ts not found`);
    }
    if (!ctx.env.hasContent(t.id))
      e.push(`${at}: published without documentation (src/content/tools/${t.id}.md)`);
    if (!t.seo?.title?.trim()) e.push(`${at}: published without seo.title`);
    if (!t.seo?.description?.trim()) e.push(`${at}: published without seo.description`);
    if (t.references.length === 0) e.push(`${at}: published without references`);
    if (!t.lastMeaningfulModified || !ISO_DATE.test(t.lastMeaningfulModified))
      e.push(`${at}: published without a valid lastMeaningfulModified (YYYY-MM-DD)`);
  }
  return e;
}
