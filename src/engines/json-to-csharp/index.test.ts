import { describe, expect, it } from 'vitest';
import { code, ORDER, sharedCases } from '../json-types/test-support';
import type { Engine } from '../../workspace/contracts';
import { engine } from './index';

describe('json-to-csharp', () => {
  it('writes C# with nullable types and the attribute of each library', () => {
    const text = code(engine, ORDER);
    expect(text).toContain('[JsonPropertyName("order_id")]\n    public int OrderId { get; set; }');
    expect(text).toContain('public DateTimeOffset PlacedAt { get; set; }');
    expect(text).toContain('public List<Item> Items { get; set; } = new();');
    expect(text).toContain('public bool? Gift { get; set; }');
    const record = code(engine, ORDER, { style: 'record', library: 'newtonsoft', decimals: true });
    expect(record).toContain('using Newtonsoft.Json;');
    expect(record).toContain('[property: JsonProperty("price")] decimal Price,');
  });

  it('gives two objects of the same name different classes', () => {
    const text = code(engine, { a: { item: { x: 1 } }, b: { item: { y: 1 } } });
    expect(text).toContain('public class Item\n');
    expect(text).toContain('public class Item2\n');
  });

  sharedCases(engine as Engine<undefined>);
});
