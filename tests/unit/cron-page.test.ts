import { getEntry } from 'astro:content';
import { expect, it } from 'vitest';
import { COMMON_SCHEDULES } from '../../src/engines/cron-build';

it('lists the same common schedules on the page as in the builder', async () => {
  const body = (await getEntry('tools', 'cron-expression-parser'))?.body ?? '';
  const section = /## Common cron schedules([\s\S]*?)\n## /.exec(body)?.[1] ?? '';
  const rows = [...section.matchAll(/^\| `([^`]+)` \| (.+) \|$/gm)].map((m) => ({
    expression: m[1],
    label: m[2],
  }));
  expect(rows).toEqual(COMMON_SCHEDULES);
});
