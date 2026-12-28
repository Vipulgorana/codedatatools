import { describe, expect, it } from 'vitest';
import { cleanSelection, menuEntries, shownActions, ACTIONS } from '../../extension/src/actions';
import { readAnswer } from '../../src/client/extension';
import { registry } from '../../src/registry';

describe('browser extension', () => {
  it('offers only published tools, under their real address', () => {
    for (const { id, slug } of ACTIONS)
      expect(registry.tools.find((t) => t.id === id)).toMatchObject({ slug, status: 'published' });
  });

  it('puts several actions into a submenu and lets a single one name the site', () => {
    const all = menuEntries(ACTIONS);
    expect(all[0]).toEqual({ id: 'codedatatools', title: 'Code Data Tools' });
    expect(all.slice(1).every((e) => e.parentId === 'codedatatools')).toBe(true);
    const hidden = ACTIONS.slice(1).map((a) => a.id);
    expect(menuEntries(shownActions(hidden))).toEqual([
      { id: 'jwt-decoder', title: 'Decode JWT in Code Data Tools' },
    ]);
    expect(menuEntries([])).toEqual([]);
    expect(shownActions('damaged')).toEqual(ACTIONS);
  });

  it('removes what is copied along with a token, and only there', () => {
    expect(cleanSelection('jwt-decoder', ' Authorization: Bearer a.b.c\n')).toBe('a.b.c');
    expect(cleanSelection('jwt-decoder', 'bearer a.b.c')).toBe('a.b.c');
    expect(cleanSelection('url-decoder', 'Bearer a%20b')).toBe('Bearer a%20b');
  });

  it('takes only a text from the answer of the extension', () => {
    expect(readAnswer({ text: 'a' })).toEqual({ texts: ['a'], selection: 'filled' });
    expect(readAnswer({ text: '' })).toEqual({ texts: [], selection: 'unread' });
    for (const other of [undefined, null, 'text', {}, []])
      expect(readAnswer(other)).toBeUndefined();
  });
});
