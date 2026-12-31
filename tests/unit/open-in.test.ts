import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { registry } from '../../src/registry';
import { FILE_TOOLS, openTargets, OWN_POLICY } from '../../src/registry/open-in';
import { offer, take, takeFiles } from '../../src/workspace/handover';

const targetsOf = (id: string): string[] => {
  const tool = registry.tools.find((t) => t.id === id);
  if (!tool) throw new Error(id);
  return openTargets(registry, tool).map((t) => t.slug);
};

describe('open a result in another tool (ADR-073)', () => {
  it('offers the tools that read the format, related tools first and Text Diff last', () => {
    const slugs = targetsOf('json-formatter');
    expect(slugs.slice(0, 2)).toEqual(['json-minifier', 'json-viewer']);
    expect(slugs).toEqual(expect.arrayContaining(['json-diff', 'json-to-csv', 'json-to-yaml']));
    expect(slugs.at(-1)).toBe('text-diff');
    expect(slugs).not.toContain('json-formatter');
    expect(targetsOf('json-to-csv')).toEqual(
      expect.arrayContaining(['csv-to-json', 'csv-to-excel', 'csv-to-sql', 'csv-to-markdown']),
    );
    expect(targetsOf('json-to-csv').at(-1)).toBe('text-diff');
  });

  it('offers nothing where the result is no text for another tool', () => {
    for (const id of ['json-validator', 'svg-to-png', 'base64-to-image', 'json-diff'])
      expect(targetsOf(id), id).toEqual([]);
  });

  it('never crosses to or from a page with its own security policy', () => {
    const headers = readFileSync('public/_headers', 'utf8');
    const own = [...headers.matchAll(/^\/([\w-]+)\n\s+! Content-Security-Policy/gm)].map(
      (m) => m[1],
    );
    expect(own.sort()).toEqual([...OWN_POLICY].sort());
    for (const tool of registry.tools) {
      const slugs = openTargets(registry, tool).map((t) => t.slug);
      expect(slugs.filter((s) => own.includes(s))).toEqual([]);
      if (own.includes(tool.slug)) expect(slugs).toEqual([]);
    }
  });

  it('gives the text to one workspace only', () => {
    offer({ texts: ['a'], from: 'X' });
    expect(take()).toEqual({ texts: ['a'], from: 'X' });
    expect(take()).toBeUndefined();
  });

  it('sends images to image tools and PDFs to PDF tools, related ones first (ADR-102)', () => {
    const resizer = targetsOf('image-resizer');
    expect(resizer.slice(0, 2)).toEqual(['image-compressor', 'image-converter']);
    expect(resizer).toContain('images-to-pdf');
    expect(resizer).not.toContain('compress-pdf');
    expect(resizer).not.toContain('image-resizer');
    expect(targetsOf('images-to-pdf')).toEqual(expect.arrayContaining(['merge-pdf', 'sign-pdf']));
    expect(targetsOf('pdf-to-jpg')).toContain('image-compressor');
    expect(targetsOf('video-to-gif')).toEqual(['gif-compressor']);
    for (const id of ['protect-pdf', 'png-to-ico']) expect(targetsOf(id), id).toEqual([]);
  });

  it('knows every tool that takes or makes image and PDF files', () => {
    const files = registry.tools
      .filter((t) => t.template === 'image' || t.primaryCategory === 'video-tools')
      .map((t) => t.id);
    expect(Object.keys(FILE_TOOLS).sort()).toEqual(files.sort());
  });

  it('gives files only to a workspace that takes files', () => {
    const file = new File(['x'], 'x.png');
    offer({ texts: ['a'] });
    expect(takeFiles()).toBeUndefined();
    expect(take()).toEqual({ texts: ['a'] });
    offer({ texts: [], files: [file], from: 'X' });
    expect(takeFiles()).toEqual({ files: [file], from: 'X' });
    expect(takeFiles()).toBeUndefined();
  });
});
