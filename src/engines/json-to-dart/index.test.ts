import { describe, expect, it } from 'vitest';
import { code, ORDER, sharedCases } from '../json-types/test-support';
import type { Engine } from '../../workspace/contracts';
import { engine } from './index';

describe('json-to-dart', () => {
  it('writes Dart that accepts 20 where a double is expected', () => {
    const text = code(engine, ORDER);
    expect(text).toContain("price: (json['price'] as num).toDouble(),");
    expect(text).toContain("if (gift != null) 'gift': gift,");
    expect(text).toContain("placedAt: DateTime.parse(json['placed_at'] as String),");
  });

  sharedCases(engine as Engine<undefined>);
});
