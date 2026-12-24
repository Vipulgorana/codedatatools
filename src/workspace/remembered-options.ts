/**
 * Keeps the settings of a tool in the browser (ADR-071): only choices from a list, switches and
 * numbers that differ from the default. Text fields are left out, because they can hold anything.
 */
interface Remembered {
  id: string;
  type: 'select' | 'checkbox' | 'number' | 'text';
  default: string | number | boolean;
  choices?: readonly { value: string }[];
  min?: number;
  max?: number;
}
type Values = Record<string, string | number | boolean>;

const keyOf = (toolId: string) => `cdt:opts:${toolId}`;

function isValid(spec: Remembered, value: unknown): value is string | number | boolean {
  if (spec.type === 'checkbox') return typeof value === 'boolean';
  if (spec.type === 'select') return spec.choices?.some((c) => c.value === value) ?? false;
  if (spec.type === 'number')
    return (
      typeof value === 'number' &&
      Number.isFinite(value) &&
      value >= (spec.min ?? -Infinity) &&
      value <= (spec.max ?? Infinity)
    );
  return false;
}

/** The defaults, with the stored choices that are still valid. */
export function recallOptions(toolId: string | undefined, specs: readonly Remembered[]): Values {
  const values: Values = Object.fromEntries(specs.map((s) => [s.id, s.default]));
  if (!toolId) return values;
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(keyOf(toolId)) ?? 'null');
    if (stored && typeof stored === 'object')
      for (const spec of specs) {
        const value = (stored as Record<string, unknown>)[spec.id];
        if (isValid(spec, value)) values[spec.id] = value;
      }
  } catch {
    /* Blocked or damaged storage: the defaults are fine. */
  }
  return values;
}

export function rememberOptions(
  toolId: string | undefined,
  specs: readonly Remembered[],
  values: Readonly<Values>,
): void {
  if (!toolId) return;
  const changed = specs.flatMap((s) => {
    const value = values[s.id];
    return isValid(s, value) && value !== s.default ? [[s.id, value] as const] : [];
  });
  try {
    if (changed.length > 0)
      localStorage.setItem(keyOf(toolId), JSON.stringify(Object.fromEntries(changed)));
    else localStorage.removeItem(keyOf(toolId));
  } catch {
    /* The choices still count until the page is closed. */
  }
}
