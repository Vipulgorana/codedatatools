import { describe, expect, it } from 'vitest';
import { code, ORDER, sharedCases } from '../json-types/test-support';
import type { Engine } from '../../workspace/contracts';
import { engine } from './index';

describe('json-to-python', () => {
  it('writes Python with the inner classes first', () => {
    const text = code(engine, ORDER);
    expect(text.indexOf('class Item(BaseModel)')).toBeLessThan(
      text.indexOf('class Root(BaseModel)'),
    );
    expect(text).toContain('class_: str = Field(alias="class")');
    expect(text).toContain('gift: bool | None = None');
    expect(code(engine, ORDER, { style: 'dataclass' })).toContain('@dataclass(kw_only=True)');
    const typed = code(engine, ORDER, { style: 'typeddict' });
    expect(typed).toContain('gift: NotRequired[bool]');
    expect(typed).toContain('"class": str,');
  });

  sharedCases(engine as Engine<undefined>);
});
