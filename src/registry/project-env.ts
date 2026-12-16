/**
 * Real-filesystem facts for registry validation (Node / build time only). Content files follow
 * the ADR-022 layout `src/content/tools/<id>.md|mdx`; the collection schema arrives in Prompt 06.
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  BASE_RESERVED,
  validateRegistry,
  type ValidationEnv,
  type ValidationResult,
} from './validate';
import type { Registry } from './types';

export function projectEnv(root = process.cwd()): ValidationEnv {
  // Any top-level page or public entry also occupies its URL segment.
  const fromDir = (dir: string) =>
    existsSync(join(root, dir))
      ? readdirSync(join(root, dir)).map((f) => f.replace(/\.(astro|md|mdx|ts|js|html)$/, ''))
      : [];
  const reserved = new Set<string>([
    ...BASE_RESERVED,
    ...fromDir('src/pages').filter((n) => !n.startsWith('[')),
    ...fromDir('public'),
  ]);
  return {
    reservedSlugs: reserved,
    hasContent: (id) =>
      ['md', 'mdx'].some((ext) => existsSync(join(root, 'src/content/tools', `${id}.${ext}`))),
    hasEngine: (m) => existsSync(join(root, 'src/engines', m, 'index.ts')),
    hasWorker: (m) => existsSync(join(root, 'src/engines', m, 'worker.ts')),
    hasEngineTests: (m) =>
      existsSync(join(root, 'src/engines', m)) &&
      readdirSync(join(root, 'src/engines', m)).some((f) => f.endsWith('.test.ts')),
  };
}

/** Throws with every error listed; used by getStaticPaths so invalid registries fail the build. */
export function assertValidRegistry(reg: Registry, root?: string): ValidationResult {
  const result = validateRegistry(reg, projectEnv(root));
  if (result.errors.length) {
    throw new Error(`Registry validation failed:\n- ${result.errors.join('\n- ')}`);
  }
  return result;
}
