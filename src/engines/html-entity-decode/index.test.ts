import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { engine } from './index';
import { getWhatwgEntities } from '../html-entity-shared/whatwg-entities';

const noopCtx = { progress: () => undefined };
const require = createRequire(import.meta.url);
const { decodeHTML } =
  require('../../../node_modules/.pnpm/entities@9.0.0/node_modules/entities/dist/decode.js') as {
    decodeHTML: (s: string) => string;
  };

describe('html-entity-decode', () => {
  it('decodes the entire WHATWG HTML5 named-entity table (~2,125 entries) matching independent spec oracle', () => {
    const { decodeMap } = getWhatwgEntities();
    expect(decodeMap.size).toBeGreaterThanOrEqual(2125);
    for (const [name, expected] of decodeMap) {
      const token = `&${name};`;
      const res = engine(token, undefined, noopCtx);
      expect(res.ok).toBe(true);
      expect(res.output, token).toBe(expected);
      expect(decodeHTML(token), `oracle ${token}`).toBe(expected);
    }
  });

  it('handles legacy semicolon-less entities in text vs attribute context per HTML5 rules', () => {
    expect(engine('&copy 2026 &amp &notit;', undefined, noopCtx).output).toBe('© 2026 & ¬it;');
    const attr = engine('?a=1&copy=2&reg&amp=3', { attributeContext: true }, noopCtx);
    expect(attr.output).toBe('?a=1&copy=2®&amp=3');
    expect(attr.diagnostics.some((d) => d.code === 'HTML_ENTITY_AMBIGUOUS_ATTRIBUTE')).toBe(true);
  });

  it('implements WHATWG numeric replacements (0x00, surrogates, >U+10FFFF -> U+FFFD; 0x80-0x9F -> Win-1252)', () => {
    expect(engine('&#0;&#x0;&#55296;&#x110000;', undefined, noopCtx).output).toBe(
      '\uFFFD\uFFFD\uFFFD\uFFFD',
    );
    expect(engine('&#128;&#147;&#148;&#150;&#151;&#153;', undefined, noopCtx).output).toBe(
      '€“”–—™',
    );
    expect(engine('&#65foo &#x20xyz', undefined, noopCtx).output).toBe('Afoo  xyz');
  });

  it('leaves unknown named entities and empty numeric references untouched while decoding HTML5 legacy prefixes', () => {
    const res = engine('&unknownEntity; &notARealEntity; &#; &#x; &;', undefined, noopCtx);
    expect(res.ok).toBe(true);
    expect(res.output).toBe('&unknownEntity; ¬ARealEntity; &#; &#x; &;');
    expect(res.diagnostics.some((d) => d.code === 'HTML_ENTITY_UNKNOWN_NAME')).toBe(true);
    expect(res.diagnostics.some((d) => d.code === 'HTML_ENTITY_MALFORMED')).toBe(true);
  });

  it('decodes markup entities strictly as plain text without HTML/script execution', () => {
    const res = engine('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;', undefined, noopCtx);
    expect(res.ok).toBe(true);
    expect(res.output).toBe('<img src=x onerror="alert(1)">');
  });
});
