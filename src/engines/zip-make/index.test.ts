import { inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { engine, packZip, zipName } from '.';

const ctx = { progress: () => undefined };

describe('zip maker', () => {
  it('compresses what gets smaller and stores what does not', async () => {
    const text = 'hello '.repeat(200);
    const zip = new Uint8Array(
      await (
        await packZip(
          [
            { name: 'a.txt', file: new Blob([text]) },
            { name: 'a.txt', file: new Blob(['x']) },
          ],
          new Date(2026, 0, 1),
        )
      ).arrayBuffer(),
    );
    const view = new DataView(zip.buffer);
    expect(view.getUint16(8, true)).toBe(8);
    const packed = view.getUint32(18, true);
    const start = 30 + view.getUint16(26, true);
    expect(inflateRawSync(zip.slice(start, start + packed)).toString()).toBe(text);
    expect(view.getUint16(start + packed + 8, true)).toBe(0);
    expect(new TextDecoder().decode(zip)).toContain('a (2).txt');
  });

  it('cleans the name of the ZIP file', () => {
    expect(zipName('  My photos.zip ')).toBe('My photos.zip');
    expect(zipName('a/b:c?')).toBe('a-b-c-.zip');
    expect(zipName('..')).toBe('files.zip');
  });

  it('answers the examples and says what is wrong', () => {
    expect(engine('name=x\nfiles=a.txt', undefined, ctx)).toMatchObject({ ok: true });
    expect(engine('name=x', undefined, ctx)).toMatchObject({ ok: false });
    expect(engine('files=a\nmegabytes=999', undefined, ctx)).toMatchObject({ ok: false });
  });
});
