import type { CategoryDefinition, Registry, ToolDefinition } from '../../src/registry/types';
import type { ValidationEnv } from '../../src/registry/validate';

/** A fully valid PUBLISHED tool; tests override individual fields. */
export function tool(id: string, overrides: Partial<ToolDefinition> = {}): ToolDefinition {
  return {
    id,
    slug: id,
    name: id
      .split('-')
      .map((w) => w[0]?.toUpperCase() + w.slice(1))
      .join(' '),
    icon: 'code',
    shortDescription: `Does ${id}.`,
    primaryCategory: 'cat-a',
    secondaryCategories: [],
    aliases: [],
    template: 'transform',
    io: { input: ['text'], output: ['text'] },
    engine: { module: id, worker: 'never' },
    relatedToolIds: [],
    featured: false,
    status: 'published',
    privacy: 'local',
    seo: { title: `${id} title`, description: `${id} description` },
    references: [{ title: 'Spec', url: 'https://example.org/spec' }],
    lastMeaningfulModified: '2026-12-15',
    ...overrides,
  };
}

export function draft(id: string, overrides: Partial<ToolDefinition> = {}): ToolDefinition {
  const base: ToolDefinition = { ...tool(id), references: [], status: 'draft' };
  delete base.engine;
  delete base.seo;
  delete base.lastMeaningfulModified;
  return { ...base, ...overrides };
}

export const cats: CategoryDefinition[] = [
  {
    id: 'cat-a',
    name: 'Category A',
    icon: 'code',
    shortDescription: 'A tools.',
    intro: 'Category A intro.',
  },
  {
    id: 'cat-b',
    name: 'Category B',
    icon: 'code',
    shortDescription: 'B tools.',
    intro: 'Category B intro.',
  },
  {
    id: 'cat-empty',
    name: 'Empty',
    icon: 'code',
    shortDescription: 'Nothing published.',
    intro: 'Empty intro.',
  },
];

export function reg(tools: ToolDefinition[], categories = cats): Registry {
  return { tools, categories };
}

/** Environment in which every engine/worker/content file exists unless listed as missing. */
export function env(
  missing: { content?: string[]; engine?: string[]; worker?: string[]; tests?: string[] } = {},
): ValidationEnv {
  return {
    reservedSlugs: new Set(['tools', 'guides', 'about', 'index']),
    hasContent: (id) => !missing.content?.includes(id),
    hasEngine: (m) => !missing.engine?.includes(m),
    hasWorker: (m) => !missing.worker?.includes(m),
    hasEngineTests: (m) => !missing.tests?.includes(m),
  };
}
