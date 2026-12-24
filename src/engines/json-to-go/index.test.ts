import { describe, expect, it } from 'vitest';
import { code, ORDER, sharedCases } from '../json-types/test-support';
import type { Engine } from '../../workspace/contracts';
import { engine } from './index';

describe('json-to-go', () => {
  it('writes Go structs in columns, with known initials in capitals', () => {
    const text = code(engine, ORDER);
    expect(text).toContain('\tOrderID  int       `json:"order_id"`\n');
    expect(text).toContain('\tPlacedAt time.Time `json:"placed_at"`\n');
    expect(text).toContain('\tGift  *bool   `json:"gift,omitempty"`\n');
    expect(text).toContain('import "time"');
    expect(code(engine, ORDER, { dates: false })).not.toContain('time.');
  });

  it('uses the name for the whole document', () => {
    expect(code(engine, ORDER, { rootName: 'web order' })).toContain('type WebOrder struct');
  });

  sharedCases(engine as Engine<undefined>);
});
