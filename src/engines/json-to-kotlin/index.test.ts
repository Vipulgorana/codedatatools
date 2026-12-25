import { describe, expect, it } from 'vitest';
import { code, ORDER, sharedCases } from '../json-types/test-support';
import type { Engine } from '../../workspace/contracts';
import { engine } from './index';

describe('json-to-kotlin', () => {
  it('writes Kotlin for three libraries', () => {
    expect(code(engine, ORDER)).toContain('@SerialName("order_id") val orderId: Int,');
    expect(code(engine, ORDER)).toContain('val gift: Boolean? = null,');
    expect(code(engine, ORDER, { library: 'moshi' })).toContain('@Json(name = "class")');
    expect(code(engine, ORDER, { library: 'gson' })).toContain('@SerializedName("class")');
  });

  sharedCases(engine as Engine<undefined>);
});
