/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

/** `pnpm bench:search` — measurements only (not part of `pnpm test`). */
export default getViteConfig({ test: { include: ['tests/perf/**/*.perf.ts'] } });
