/** The choices for a password on a PDF. `apply.ts` encrypts. */
import type { Engine } from '../../workspace/contracts';
import { answer, pdfProblem, readSettings } from '../pdf-shared';

export const PROTECT_CODES = ['PDF_NO_PASSWORD', 'PDF_PASSWORD_TOO_LONG'] as const;

export const CIPHERS = {
  'AES-256': 'AES-256 (recommended)',
  'AES-128': 'AES-128, for older programs',
} as const;
export type Cipher = keyof typeof CIPHERS;

export interface ProtectOptions {
  password: string;
  cipher: Cipher;
  allowPrinting: boolean;
  allowCopying: boolean;
  allowChanges: boolean;
}

/** AES-256 cuts the password after 127 bytes of UTF-8, AES-128 after 32 characters. */
export function passwordProblem(
  password: string,
  cipher: Cipher,
): { code: (typeof PROTECT_CODES)[number]; message: string } | null {
  if (!password) return { code: 'PDF_NO_PASSWORD', message: 'Type a password first.' };
  const limit = cipher === 'AES-256' ? 127 : 32;
  if (new TextEncoder().encode(password).length > limit)
    return {
      code: 'PDF_PASSWORD_TOO_LONG',
      message: `${cipher} can use a password of at most ${limit} bytes. Longer ones are cut off, so make it shorter.`,
    };
  return null;
}

/** `password=…`, `cipher=AES-256` and `forbid=printing copying changes`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const cipher = (o['cipher'] ?? 'AES-256') as Cipher;
  const problem = passwordProblem(o['password'] ?? '', cipher);
  if (problem) return pdfProblem(problem.code, problem.message);
  const forbidden = (o['forbid'] ?? '').split(/\s+/).filter(Boolean);
  return answer(
    `Encryption: ${cipher}`,
    'Opens: only with the password',
    ...['printing', 'copying', 'changes'].map(
      (what) =>
        `${what[0]?.toUpperCase()}${what.slice(1)}: ${forbidden.includes(what) ? 'programs are asked to refuse it' : 'allowed'}`,
    ),
  );
};
