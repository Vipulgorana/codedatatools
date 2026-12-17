/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    globalSetup: ['./tests/setup/astro-content-sync.ts'],
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
  },
});
