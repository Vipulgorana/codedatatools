import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isLottieText } from '../../lib/lottie';
import { engine, type LottieInfo } from './index';
import { frameScales, frameSize } from './frame';

const run = (file: unknown) =>
  engine(typeof file === 'string' ? file : JSON.stringify(file), undefined, {
    progress: () => undefined,
  });
const info = (file: unknown) => run(file).data as LottieInfo;
const codes = (file: unknown) => run(file).diagnostics.map((d) => d.code);

const base = { v: '5.7.4', fr: 30, ip: 0, op: 90, w: 300, h: 200, assets: [], layers: [] };
const shapes = (...it: unknown[]) => ({ ty: 4, shapes: [{ ty: 'gr', it }] });

describe('reading a Lottie file', () => {
  it('describes a real export', () => {
    const file = readFileSync('tests/fixtures/animation.json', 'utf8');
    expect(run(file).output).toBe(
      'Name: quokka-pulse\nSize: 120 × 80 px\nLength: 2 seconds (50 frames)\nFrame rate: 25 per second\nLayers: 2',
    );
    expect(run(`\uFEFF${file}`).ok).toBe(true);
  });

  it('counts the time from the first frame, not from zero', () => {
    expect(info({ ...base, ip: 30, op: 45 })).toMatchObject({ frames: 15, seconds: 0.5 });
    expect(run({ ...base, op: 30 }).output).toContain('Length: 1 second (30 frames)');
    expect(info({ ...base, fr: 29.97, op: 0.4 }).frames).toBe(1);
  });

  it.each([
    ['LOTTIE_EMPTY', '  \n'],
    ['LOTTIE_ZIPPED', 'PK\u0003\u0004rest'],
    ['LOTTIE_BAD_JSON', '{"v": "5.7.4", "layers": ['],
    ['LOTTIE_NOT_ANIMATION', '{"layers": [], "w": 10}'],
    ['LOTTIE_NOT_ANIMATION', '[1, 2]'],
    ['LOTTIE_NOT_ANIMATION', 'null'],
    ['LOTTIE_BAD_SIZE', { ...base, op: 0 }],
    ['LOTTIE_BAD_SIZE', { ...base, w: 0 }],
    ['LOTTIE_BAD_SIZE', { ...base, fr: -1 }],
    ['LOTTIE_BAD_SIZE', { ...base, h: 1e9 }],
    ['LOTTIE_TOO_LARGE', ' '.repeat(10 * 1024 * 1024) + '{}'],
  ])('%s', (code, file) => {
    expect(run(file).ok).toBe(false);
    expect(codes(file)).toEqual([code]);
  });
});

describe('files that would make the browser hang', () => {
  const comp = (id: string, ...uses: string[]) => ({
    id,
    layers: uses.map((refId) => ({ ty: 0, refId })),
  });

  it('refuses a composition that contains itself, directly or through another', () => {
    const layers = [{ ty: 0, refId: 'a' }];
    expect(codes({ ...base, layers, assets: [comp('a', 'a')] })).toEqual(['LOTTIE_TOO_COMPLEX']);
    expect(codes({ ...base, layers, assets: [comp('a', 'b'), comp('b', 'a')] })).toEqual([
      'LOTTIE_TOO_COMPLEX',
    ]);
  });

  it('counts a composition every time it is used', () => {
    const chain = (n: number) =>
      Array.from({ length: n }, (_, i) =>
        comp(`c${i}`, ...(i + 1 < n ? [`c${i + 1}`, `c${i + 1}`] : [])),
      );
    const layers = [{ ty: 0, refId: 'c0' }];
    expect(run({ ...base, layers, assets: chain(8) }).ok).toBe(true);
    expect(codes({ ...base, layers, assets: chain(60) })).toEqual(['LOTTIE_TOO_COMPLEX']);
  });

  it('refuses millions of copies, also when only a later keyframe asks for them', () => {
    const repeat = (k: unknown) => ({ ...base, layers: [shapes({ ty: 'rp', c: { k } })] });
    expect(run(repeat(12)).ok).toBe(true);
    expect(codes(repeat(1e9))).toEqual(['LOTTIE_TOO_COMPLEX']);
    expect(
      codes(
        repeat([
          { t: 0, s: [1] },
          { t: 9, s: [1e9] },
        ]),
      ),
    ).toEqual(['LOTTIE_TOO_COMPLEX']);
  });

  it('reads very deep nesting without running out of stack', () => {
    const deep = `${'{"it":['.repeat(3000)}${']}'.repeat(3000)}`;
    expect(run(JSON.stringify({ ...base, layers: ['X'] }).replace('"X"', deep)).ok).toBe(true);
  });
});

describe('what is taken out before playing', () => {
  it('leaves no address that the player would request', () => {
    const file = {
      ...base,
      segments: [{ time: 0 }],
      fonts: {
        list: [{ fName: 'A', fPath: 'https://evil.example/a.css', fOrigin: 'g', origin: 1 }],
      },
      assets: [
        { id: 'i', w: 10, h: 10, u: 'https://evil.example/', p: 'i.png' },
        { id: 'inside', w: 1, h: 1, u: '', p: 'data:image/png;base64,AAAA', e: 1 },
        { id: 's', u: '/audio/', p: 'https://evil.example/s.mp3' },
        { id: 'd', t: 3, u: '', p: 'https://evil.example/d.json' },
      ],
      layers: [
        { ty: 2, refId: 'i' },
        { ty: 6, refId: 's' },
        { ty: 15, refId: 'd' },
      ],
    };
    const { animation } = info(file);
    const text = JSON.stringify(animation);
    expect(text).not.toContain('evil.example');
    expect(text).not.toContain('/audio/');
    expect(text).not.toContain('segments');
    expect(text).toContain('data:image/png;base64,AAAA');
    expect(animation.layers).toEqual([{ ty: 2, refId: 'i' }]);
    expect(codes(file)).toEqual(['LOTTIE_MISSING_IMAGES', 'LOTTIE_NOT_PLAYED']);
    expect(
      run(file)
        .diagnostics.map((d) => d.message)
        .join(),
    ).toContain('1 picture is missing, because the file only names it.');
    expect(run(file).diagnostics[1]?.message).toContain('uses sound and data files,');
  });

  it('gives no element of the page an ID or class from the file', () => {
    const file = {
      ...base,
      layers: [{ ...shapes({ ty: 'fl', ln: 'main', cl: 'x' }), ln: 'main', cl: 'x' }],
    };
    expect(JSON.stringify(info(file).animation)).not.toMatch(/"(ln|cl)"/);
  });

  it('says that expressions and cameras are left out', () => {
    const o = { a: 0, k: 100, x: 'var $bm_rt = wiggle(2, 30);' };
    expect(codes({ ...base, layers: [{ ty: 4, ks: { o } }, { ty: 13 }] })).toEqual([
      'LOTTIE_NOT_PLAYED',
    ]);
    // Easing has an "x" as well, which is no program.
    const easing = { a: 1, k: [{ t: 0, s: [0], i: { x: 0.8, y: 1 } }] };
    expect(codes({ ...base, layers: [{ ty: 4, ks: { o: easing } }] })).toEqual([]);
  });

  it('mentions device fonts only when the letters are not in the file', () => {
    const layers = [{ ty: 5 }];
    expect(codes({ ...base, layers })).toEqual(['LOTTIE_DEVICE_FONTS']);
    expect(codes({ ...base, layers, chars: [{ ch: 'a' }] })).toEqual([]);
  });
});

describe('telling animations from other JSON', () => {
  it.each([
    [true, JSON.stringify(base)],
    [true, `\uFEFF ${JSON.stringify(base, null, 2)}`],
    [false, '{"layers": [], "w": 1, "h": 1}'],
    [false, `[${JSON.stringify(base)}]`],
    [false, `{"file": ${JSON.stringify(base)}}`],
    [false, JSON.stringify({ ...base, fr: '30' })],
    [false, JSON.stringify(base).slice(0, -1)],
    [false, ''],
  ])('%s: %s', (expected, text) => expect(isLottieText(text)).toBe(expected));
});

describe('sizes of a saved frame', () => {
  it('leaves out what is too large and always offers one', () => {
    expect(frameScales(200, 100)).toEqual([1, 2, 4]);
    expect(frameScales(1920, 1080)).toEqual([1, 2, 4]);
    expect(frameScales(3000, 100)).toEqual([1, 2]);
    const [only = 0, ...others] = frameScales(16_000, 8_000);
    expect(others).toEqual([]);
    expect(frameSize(16_000, 8_000, only)).toEqual({ width: 8000, height: 4000 });
    expect(frameSize(0.2, 10, 1)).toEqual({ width: 1, height: 10 });
  });
});
