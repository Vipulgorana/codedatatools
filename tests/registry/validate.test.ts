import { describe, expect, it } from 'vitest';
import { validateRegistry } from '../../src/registry/validate';
import type { ToolDefinition } from '../../src/registry/types';
import { cats, draft, env, reg, tool } from './fixtures';

const errorsOf = (tools: ToolDefinition[], e = env(), categories = cats) =>
  validateRegistry(reg(tools, categories), e).errors;

describe('registry validation', () => {
  it('accepts a valid registry', () => {
    const r = validateRegistry(
      reg([tool('a-tool', { relatedToolIds: ['b-tool'] }), tool('b-tool'), draft('c-tool')]),
      env(),
    );
    expect(r.errors).toEqual([]);
  });

  it('rejects duplicate ids and duplicate slugs (= duplicate canonical URLs)', () => {
    expect(errorsOf([tool('a-tool'), tool('a-tool')]).join()).toMatch(/duplicate tool id "a-tool"/);
    expect(errorsOf([tool('a-tool'), tool('b-tool', { slug: 'a-tool' })]).join()).toMatch(
      /URL \/a-tool claimed by tool "a-tool" and tool "b-tool"/,
    );
  });

  it('rejects collisions with categories, reserved paths and previous slugs', () => {
    expect(errorsOf([tool('cat-a')]).join()).toMatch(
      /URL \/cat-a claimed by tool "cat-a" and category "cat-a"/,
    );
    expect(errorsOf([tool('tools')]).join()).toMatch(/URL \/tools .* is reserved/);
    expect(
      errorsOf([tool('a-tool'), tool('b-tool', { previousSlugs: ['a-tool'] })]).join(),
    ).toMatch(/claimed by tool "a-tool" and tool "b-tool" \(previous slug\)/);
  });

  it('rejects invalid slugs and ids', () => {
    expect(errorsOf([tool('Bad_Slug')]).join()).toMatch(/invalid/);
  });

  it('rejects unknown categories and secondary = primary', () => {
    expect(errorsOf([tool('a-tool', { primaryCategory: 'nope' })]).join()).toMatch(
      /unknown primary category "nope"/,
    );
    expect(errorsOf([tool('a-tool', { secondaryCategories: ['cat-a'] })]).join()).toMatch(
      /repeats primary/,
    );
    expect(errorsOf([tool('a-tool', { secondaryCategories: ['zzz'] })]).join()).toMatch(
      /unknown secondary/,
    );
  });

  it('rejects missing and self related-tool references', () => {
    expect(errorsOf([tool('a-tool', { relatedToolIds: ['ghost'] })]).join()).toMatch(
      /unknown related tool "ghost"/,
    );
    expect(errorsOf([tool('a-tool', { relatedToolIds: ['a-tool'] })]).join()).toMatch(
      /lists itself/,
    );
  });

  it('rejects invalid publication status and privacy values from untyped data', () => {
    const bad = {
      ...tool('a-tool'),
      status: 'live',
      privacy: 'cloud',
    } as unknown as ToolDefinition;
    const errors = errorsOf([bad]).join();
    expect(errors).toMatch(/invalid status "live"/);
    expect(errors).toMatch(/invalid privacy class "cloud"/);
  });

  it('published tools require engine, worker when used, content, SEO fields, references and date', () => {
    const missingAll = { ...draft('a-tool'), status: 'published' } as ToolDefinition;
    const e = errorsOf([missingAll]).join('\n');
    for (const m of [
      'engine binding',
      'seo.title',
      'seo.description',
      'references',
      'lastMeaningfulModified',
    ])
      expect(e).toContain(m);

    expect(errorsOf([tool('a-tool')], env({ content: ['a-tool'] })).join()).toMatch(
      /without documentation/,
    );
    expect(errorsOf([tool('a-tool')], env({ engine: ['a-tool'] })).join()).toMatch(
      /engine .* not found/,
    );
    expect(
      errorsOf(
        [tool('a-tool', { engine: { module: 'a-tool', worker: 'threshold' } })],
        env({ worker: ['a-tool'] }),
      ).join(),
    ).toMatch(/worker .* not found/);
  });

  it('drafts need no engine, content or SEO fields', () => {
    expect(errorsOf([draft('a-tool')], env({ content: ['a-tool'], engine: ['a-tool'] }))).toEqual(
      [],
    );
  });

  it('rejects an alias equal to another tool name; warns on shared aliases', () => {
    expect(errorsOf([tool('a-tool', { aliases: ['B Tool'] }), tool('b-tool')]).join()).toMatch(
      /is the name of "b-tool"/,
    );
    const r = validateRegistry(
      reg([tool('a-tool', { aliases: ['x'] }), tool('b-tool', { aliases: ['X'] })]),
      env(),
    );
    expect(r.warnings.join()).toMatch(/alias "X" used by "a-tool" and "b-tool"/);
  });

  it('validates task groups: unknown tools, non-members, duplicates, ungrouped published members', () => {
    const [catA, catB] = cats;
    if (!catA || !catB) throw new Error('fixture categories missing');
    const grouped = (toolIds: string[][]) => [
      { ...catA, taskGroups: toolIds.map((ids, i) => ({ heading: `G${i}`, toolIds: ids })) },
      catB,
    ];
    expect(errorsOf([tool('a-tool')], env(), grouped([['a-tool', 'ghost']])).join()).toMatch(
      /unknown tool "ghost"/,
    );
    expect(
      errorsOf(
        [tool('a-tool'), tool('b-tool', { primaryCategory: 'cat-b' })],
        env(),
        grouped([['a-tool', 'b-tool']]),
      ).join(),
    ).toMatch(/not a member/);
    expect(errorsOf([tool('a-tool')], env(), grouped([['a-tool'], ['a-tool']])).join()).toMatch(
      /several task groups/,
    );
    expect(errorsOf([tool('a-tool'), tool('c-tool')], env(), grouped([['a-tool']])).join()).toMatch(
      /"c-tool" missing from task groups/,
    );
  });

  it('warns when a published tool has fewer than 3 published related tools', () => {
    const r = validateRegistry(reg([tool('a-tool')]), env());
    expect(r.errors).toEqual([]);
    expect(r.warnings.join()).toMatch(/0 published related tools/);
  });
});
