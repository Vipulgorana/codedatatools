import { describe, expect, it } from 'vitest';
import { latin1, makePdf, readPdf } from '../../../tests/support/pdf';
import { openPdf, rebuild, savePdf } from '../pdf-document';
import { protect } from './apply';
import { CIPHERS, engine, passwordProblem, PROTECT_CODES, type ProtectOptions } from './index';

const ALL = { allowPrinting: true, allowCopying: true, allowChanges: true };
async function locked(options: Partial<ProtectOptions> = {}): Promise<Uint8Array> {
  const made = await rebuild(await openPdf(await makePdf('Pay', 2)));
  protect(made, { password: 'maple-orbit', cipher: 'AES-256', ...ALL, ...options });
  return savePdf(made);
}

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

describe('pdf-protect', () => {
  it.each(Object.keys(CIPHERS) as (keyof typeof CIPHERS)[])(
    'encrypts with %s so that another reader needs the password',
    async (cipher) => {
      const bytes = await locked({ cipher });
      expect(latin1(bytes)).not.toContain('Pay title');
      await expect(readPdf(bytes)).rejects.toThrow(/password/i);
      await expect(readPdf(bytes, 'maple')).rejects.toThrow(/password/i);
      const opened = await readPdf(bytes, 'maple-orbit');
      expect(opened.text).toEqual(['Pay page 1', 'Pay page 2']);
      expect(opened.title).toBe('Pay title');
      expect(opened.fields['Pay-2']).toBe('Pay value 2');
    },
  );

  it('opens again here with the password only', async () => {
    const bytes = await locked({ password: 'Zoë 42 – ok' });
    await expect(openPdf(bytes)).rejects.toMatchObject({ code: 'PDF_PASSWORD_NEEDED' });
    await expect(openPdf(bytes, 'zoe')).rejects.toMatchObject({ code: 'PDF_PASSWORD_WRONG' });
    const free = await savePdf(await rebuild(await openPdf(bytes, 'Zoë 42 – ok')));
    expect((await readPdf(free)).text).toEqual(['Pay page 1', 'Pay page 2']);
    expect(latin1(free)).not.toContain('/Encrypt');
  });

  it('notes what a reader should refuse', async () => {
    // PDF.js lists what is allowed: 4 print, 8 change, 16 copy, 2048 print in high quality.
    const allowed = async (options: Partial<ProtectOptions>) => [
      ...((await readPdf(await locked(options), 'maple-orbit')).permissions ?? []),
    ];
    const none = await allowed({ allowPrinting: false, allowCopying: false, allowChanges: false });
    for (const flag of [4, 8, 16, 2048]) expect(none).not.toContain(flag);
    const print = await allowed({ allowCopying: false, allowChanges: false });
    expect(print).toEqual(expect.arrayContaining([4, 2048]));
    expect(print).not.toContain(16);
    const copy = await allowed({ allowPrinting: false, allowChanges: false });
    expect(copy).toContain(16);
    expect(copy).not.toContain(4);
  });

  it('refuses a password that would be cut off', () => {
    expect(passwordProblem('', 'AES-256')?.code).toBe('PDF_NO_PASSWORD');
    expect(passwordProblem('x'.repeat(127), 'AES-256')).toBeNull();
    expect(passwordProblem('ü'.repeat(64), 'AES-256')?.code).toBe('PDF_PASSWORD_TOO_LONG');
    expect(passwordProblem('x'.repeat(33), 'AES-128')?.message).toMatch(/at most 32/);
  });

  it('answers for the examples of the page and documents every code', () => {
    expect(run('password=a\nforbid=printing')).toMatchObject({
      ok: true,
      output: expect.stringContaining('Printing: programs are asked to refuse it') as string,
    });
    const codes = ['', `password=${'x'.repeat(200)}`].map((input) => {
      const result = run(input);
      return result.diagnostics[0]?.code;
    });
    expect(codes).toEqual([...PROTECT_CODES]);
  });
});
