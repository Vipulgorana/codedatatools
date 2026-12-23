import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildNotices, modulePackageDir } from '../../integrations/third-party-notices.mjs';
import notices from '../../src/notices/notices.json';

describe('third-party notices: source of a bundled module', () => {
  it('finds the package directory, scoped or not, in the pnpm layout', () => {
    const base = '/repo/node_modules/.pnpm';
    expect(modulePackageDir(`${base}/react@19.3.1/node_modules/react/index.js`)).toBe(
      `${base}/react@19.3.1/node_modules/react`,
    );
    expect(
      modulePackageDir(`\0${base}/@a+b@1.0.0/node_modules/@a/b/dist/x.js?commonjs-module`),
    ).toBe(`${base}/@a+b@1.0.0/node_modules/@a/b`);
  });

  it('ignores our own code and maps the helpers that build tools add', () => {
    expect(modulePackageDir('/repo/src/engines/json-format/index.ts')).toBeNull();
    expect(modulePackageDir('\0vite/preload-helper.js')).toMatch(/[\\/]vite$/);
    expect(modulePackageDir('\0rolldown/runtime.js')).toMatch(/[\\/]rolldown$/);
  });

  it('stops the build on generated code from an unknown tool', () => {
    expect(() => modulePackageDir('\0other-tool/helper.js')).toThrow(/unknown source/);
  });
});

describe('third-party notices: published list', () => {
  const byName = new Map(notices.flatMap((n) => n.components.map((c) => [c.name, n] as const)));

  it('has a copyright line in every text and lists no component twice', () => {
    expect(byName.size).toBe(notices.flatMap((n) => n.components).length);
    // The Apache text that ships with Material Symbols names no holder.
    for (const n of notices)
      if (n.license !== 'Apache-2.0') expect(n.text, n.components[0]?.name).toMatch(/Copyright/);
  });

  it('contains the licence files of the fonts, icons and entity table unchanged', () => {
    for (const [name, file] of [
      ['Inter', 'public/fonts/LICENSE-inter.txt'],
      ['JetBrains Mono', 'public/fonts/LICENSE-jetbrains-mono.txt'],
      ['Material Symbols', 'src/icons/LICENSE-material-symbols.txt'],
      [
        'HTML Standard, named character references',
        'src/engines/html-entity-shared/LICENSE-whatwg-html.txt',
      ],
    ] as const)
      expect(byName.get(name)?.text.trim(), name).toBe(readFileSync(file, 'utf8').trim());
  });

  it('leaves out the licences of the software Vite only uses itself', () => {
    const text = byName.get('vite')?.text ?? '';
    expect(text).toContain('VoidZero');
    expect(text).not.toMatch(/bundled dependencies/i);
  });

  it('puts packages with the same text in one entry', () => {
    const dir = (p: string) => modulePackageDir(`${process.cwd()}/node_modules/${p}/index.js`);
    const groups = buildNotices([dir('react'), dir('react-dom'), dir('react')] as string[]);
    const react = groups.find((g) => g.components.some((c) => c.name === 'react'));
    expect(react?.components.map((c) => c.name)).toEqual(['react', 'react-dom']);
  });
});
