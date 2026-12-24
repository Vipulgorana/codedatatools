import { describe, expect, it } from 'vitest';
import { engine, UNLOCK_CODES } from './index';
import { PDF_PROBLEMS } from '../pdf-shared/problems';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

// Decryption itself is tested in pdf-document and pdf-protect.
describe('pdf-unlock', () => {
  it('needs the password when the file asks for one', () => {
    expect(run('open=password')).toMatchObject({
      ok: false,
      diagnostics: [{ code: 'PDF_PASSWORD_NEEDED' }],
    });
    expect(run('open=password\ntyped=yes')).toMatchObject({ ok: true });
    expect(run('open=free')).toMatchObject({ ok: true });
  });

  it('documents every problem that a file can have', () => {
    expect([...UNLOCK_CODES].sort()).toEqual(Object.keys(PDF_PROBLEMS).sort());
  });
});
