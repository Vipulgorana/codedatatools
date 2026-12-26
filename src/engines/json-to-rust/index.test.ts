import { describe, expect, it } from 'vitest';
import { engine } from './index';

const ctx = { progress: () => undefined };

describe('json-to-rust', () => {
  it('renames to snake_case, makes missing fields optional and escapes keywords', () => {
    const out = engine('{"userId":1,"type":"a","items":[{"n":1},{}]}', {}, ctx).output ?? '';
    expect(out).toContain('#[serde(rename = "userId")]\n    pub user_id: i32,');
    expect(out).toContain('#[serde(rename = "type")]\n    pub type_field: String,');
    expect(out).toContain('pub n: Option<i32>,');
    expect(out).toContain('pub items: Vec<Item>,');
  });
  it('keeps numbers beyond 64 bits as a JSON value', () => {
    expect(engine('{"n":123456789012345678901234567890}', {}, ctx).output).toContain(
      'pub n: serde_json::Value,',
    );
  });
  it('reports broken JSON', () => {
    expect(engine('{"a":1,}', {}, ctx).ok).toBe(false);
  });
});
