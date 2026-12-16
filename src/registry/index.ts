/**
 * The registry: single source of truth for catalogue metadata (ADR-007).
 * Tool files are discovered automatically — adding a tool means adding one file in ./tools/
 * (no edits here). Eager import is safe: tool files contain metadata only, never engines.
 */
import { categories } from './categories';
import type { Registry, ToolDefinition } from './types';

const modules = import.meta.glob<{ default: ToolDefinition }>('./tools/*.ts', { eager: true });

export const tools: readonly ToolDefinition[] = Object.entries(modules)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([file, mod]) => {
    const expected = file.replace(/^\.\/tools\/|\.ts$/g, '');
    if (mod.default.id !== expected) {
      throw new Error(`${file}: id "${mod.default.id}" must match the file name "${expected}"`);
    }
    return mod.default;
  });

export const registry: Registry = { tools, categories };

export * from './queries';
export type * from './types';
