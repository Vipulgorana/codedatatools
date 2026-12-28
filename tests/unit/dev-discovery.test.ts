import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isEligibleDevTool } from '../../src/layout/dev-discovery';
import { workspaceLoaders } from '../../src/islands/workspace/registry';
import { registry } from '../../src/registry';
import { buildSearchIndex } from '../../src/search/index-data';
import { PUBLISHED_COUNT } from '../support/catalogue';

describe('dev-only discovery promotion (13F.1)', () => {
  it('identifies all implemented tools (excluding only deferred html-minifier per ADR-042) as eligible', () => {
    const eligible = registry.tools.filter((t) => {
      const hasEngine = Boolean(
        t.engine?.module && existsSync(`src/engines/${t.engine.module}/index.ts`),
      );
      const hasWorkspace = Object.prototype.hasOwnProperty.call(workspaceLoaders, t.id);
      const docPath = `src/content/tools/${t.id}.md`;
      const hasContent = existsSync(docPath) && readFileSync(docPath, 'utf8').trim().length > 0;
      return isEligibleDevTool(t, { hasEngine, hasWorkspace, hasContent });
    });
    expect(eligible.map((t) => t.id)).toHaveLength(PUBLISHED_COUNT);
    expect(
      eligible.every((t) =>
        [
          'json-tools',
          'csv-tools',
          'chart-tools',
          'xml-tools',
          'sql-tools',
          'encoding-tools',
          'html-tools',
          'css-tools',
          'image-tools',
          'pdf-tools',
          'video-tools',
          'generator-tools',
          'text-tools',
          'yaml-tools',
          'developer-tools',
        ].includes(t.primaryCategory),
      ),
    ).toBe(true);
    expect(registry.tools.filter((t) => !eligible.includes(t)).map((t) => t.id)).toEqual([
      'html-minifier',
    ]);
  });

  it('excludes drafts that lack engine, workspace, documentation or SEO metadata', () => {
    const base = registry.tools.find((t) => t.id === 'json-formatter');
    expect(base).toBeDefined();
    if (!base) return;
    const sampleDraft = { ...base, status: 'draft' as const };
    expect(
      isEligibleDevTool(sampleDraft, { hasEngine: false, hasWorkspace: true, hasContent: true }),
    ).toBe(false);
    expect(
      isEligibleDevTool(sampleDraft, { hasEngine: true, hasWorkspace: false, hasContent: true }),
    ).toBe(false);
    expect(
      isEligibleDevTool(sampleDraft, { hasEngine: true, hasWorkspace: true, hasContent: false }),
    ).toBe(false);
    expect(
      isEligibleDevTool(
        { ...sampleDraft, seo: { title: '', description: '' } },
        { hasEngine: true, hasWorkspace: true, hasContent: true },
      ),
    ).toBe(false);
  });

  it('marks promoted drafts in search index only when draftIds are provided', () => {
    const prodIdx = buildSearchIndex(registry);
    expect(prodIdx.tools).toHaveLength(PUBLISHED_COUNT);
    expect(prodIdx.tools.every((t) => t.draft === undefined)).toBe(true);

    const draftIds = new Set(['json-formatter']);
    const devIdx = buildSearchIndex(registry, draftIds);
    expect(devIdx.tools).toHaveLength(PUBLISHED_COUNT);
    expect(devIdx.tools.find((t) => t.id === 'json-minifier')?.draft).toBeUndefined();
    expect(devIdx.tools.find((t) => t.id === 'json-formatter')?.draft).toBe(true);
  });
});
