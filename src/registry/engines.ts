/**
 * Lazy engine resolution contract (ADR-007, ADR-024). Imported ONLY by tool-page islands
 * (Prompt 10+), never by the registry, layouts or listing pages. `import.meta.glob` without
 * `eager` produces one lazily loaded chunk per engine; nothing is bundled until called.
 * Engine modules themselves are created in Prompt 10/11.
 */
const loaders = import.meta.glob('../engines/*/index.ts');

export function hasEngineModule(module: string): boolean {
  return `../engines/${module}/index.ts` in loaders;
}

export async function loadEngine(module: string): Promise<unknown> {
  const load = loaders[`../engines/${module}/index.ts`];
  if (!load) throw new Error(`No engine module "${module}"`);
  return load();
}
