/**
 * How many tools and categories the pages have to show, read from the files themselves and not
 * through the registry code under test. The names are listed in tests/registry/catalogue.test.ts.
 */
import { readdirSync, readFileSync } from 'node:fs';

const sources = readdirSync('src/registry/tools').map((f) =>
  readFileSync(`src/registry/tools/${f}`, 'utf8'),
);
export const TOOL_COUNT = sources.length;
export const PUBLISHED_COUNT = sources.filter((s) => /^ {2}status: 'published'/m.test(s)).length;
export const CATEGORY_COUNT = [
  ...readFileSync('src/registry/categories.ts', 'utf8').matchAll(/^ {4}id: '/gm),
].length;
