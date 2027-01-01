import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NO_ANALYTICS_TOOL_IDS, RESULT_ON_PAGE_TOOL_IDS } from '../../src/analytics/config';
import { registry } from '../../src/registry';

describe('counting when a tool gives a result (ADR-126)', () => {
  it('lists tools that exist and that may be counted', () => {
    const ids = registry.tools.map((tool) => tool.id);
    for (const id of RESULT_ON_PAGE_TOOL_IDS) {
      expect(ids).toContain(id);
      expect(NO_ANALYTICS_TOOL_IDS).not.toContain(id);
    }
    expect(new Set(RESULT_ON_PAGE_TOOL_IDS).size).toBe(RESULT_ON_PAGE_TOOL_IDS.length);
  });

  it('every workspace copies, pastes and downloads through src/workspace/deliver.ts', () => {
    const folder = 'src/islands/workspace';
    const around = readdirSync(folder, { recursive: true, encoding: 'utf8' })
      .filter((file) => /\.tsx?$/.test(file))
      .filter((file) =>
        /clipboard\s*\??\.\s*(write|writeText|readText)\s*\(|createElement\('a'\)/.test(
          readFileSync(`${folder}/${file}`, 'utf8'),
        ),
      );
    expect(around).toEqual([]);
  });
});
