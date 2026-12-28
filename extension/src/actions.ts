/** What the right-click menu offers. The slugs are checked against the registry by a unit test. */
export interface Action {
  /** Menu item and tool ID. */
  id: string;
  slug: string;
  label: string;
}

export const ACTIONS: readonly Action[] = [
  { id: 'jwt-decoder', slug: 'jwt-decoder', label: 'Decode JWT' },
  { id: 'json-formatter', slug: 'json-formatter', label: 'Format JSON' },
  { id: 'base64-decoder', slug: 'base64-decoder', label: 'Decode Base64' },
  { id: 'url-decoder', slug: 'url-decoder', label: 'Decode URL' },
  {
    id: 'unix-timestamp-converter',
    slug: 'unix-timestamp-converter',
    label: 'Convert Unix timestamp',
  },
];

/** Storage key for the IDs of the actions that are switched off. */
export const HIDDEN_KEY = 'menu-hidden';

export function shownActions(hidden: unknown): readonly Action[] {
  const off = Array.isArray(hidden) ? (hidden as unknown[]) : [];
  return ACTIONS.filter((action) => !off.includes(action.id));
}

export interface MenuEntry {
  id: string;
  title: string;
  parentId?: string;
}

export const MENU_ID = 'codedatatools';

/** One action stands alone and names the site; several share one entry with a submenu. */
export function menuEntries(actions: readonly Action[]): MenuEntry[] {
  const [first] = actions;
  if (!first) return [];
  if (actions.length === 1) return [{ id: first.id, title: `${first.label} in Code Data Tools` }];
  return [
    { id: MENU_ID, title: 'Code Data Tools' },
    ...actions.map(({ id, label }) => ({ id, title: label, parentId: MENU_ID })),
  ];
}

/** The selected text as the tool expects it: a copied header often brings "Bearer" along. */
export function cleanSelection(actionId: string, text: string): string {
  const trimmed = text.trim();
  return actionId === 'jwt-decoder'
    ? trimmed.replace(/^(?:authorization\s*:\s*)?bearer\s+/i, '')
    : trimmed;
}
