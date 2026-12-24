import {
  generatePasswords,
  PASSWORD_MAX_COUNT,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '../../engines/password-generate';
import {
  generatePassphrases,
  PASSPHRASE_MAX_WORDS,
  PASSPHRASE_MIN_WORDS,
} from '../../engines/password-generate/passphrase';
import { GenerateWorkspace, type GenerateWorkspaceConfig } from './GenerateWorkspace';

const WORD_OPTIONS = new Set(['words', 'separator', 'capitalize', 'addNumber']);
const SHARED_OPTIONS = new Set(['kind', 'count']);

export function PasswordGenerator({ name }: { name: string; sample: string; slug: string }) {
  const config: GenerateWorkspaceConfig = {
    toolName: name,
    processLabel: 'Regenerate Passwords',
    processIcon: 'password',
    outputLabel: 'Generated passwords',
    downloadName: 'passwords.txt',
    securityNote:
      'Uses Web Crypto (crypto.getRandomValues) with unbiased rejection sampling. Passwords stay only in active memory and are never saved or sent.',
    isShown: (id, values) =>
      SHARED_OPTIONS.has(id) || WORD_OPTIONS.has(id) === (values['kind'] === 'words'),
    options: [
      {
        type: 'select',
        id: 'kind',
        label: 'Made of',
        default: 'characters',
        choices: [
          { value: 'characters', label: 'Characters' },
          { value: 'words', label: 'Words' },
        ],
      },
      {
        type: 'number',
        id: 'words',
        label: 'Words',
        hint: 'Six or more for an important account.',
        default: 6,
        min: PASSPHRASE_MIN_WORDS,
        max: PASSPHRASE_MAX_WORDS,
      },
      {
        type: 'number',
        id: 'length',
        label: 'Length',
        default: 16,
        min: PASSWORD_MIN_LENGTH,
        max: PASSWORD_MAX_LENGTH,
      },
      {
        type: 'number',
        id: 'count',
        label: 'Count',
        default: 5,
        min: 1,
        max: PASSWORD_MAX_COUNT,
      },
      {
        type: 'select',
        id: 'separator',
        label: 'Between words',
        default: '-',
        choices: [
          { value: '-', label: 'Hyphen (-)' },
          { value: ' ', label: 'Space' },
          { value: '.', label: 'Dot (.)' },
          { value: '_', label: 'Underscore (_)' },
        ],
      },
      { type: 'checkbox', id: 'capitalize', label: 'Capital first letters', default: false },
      {
        type: 'checkbox',
        id: 'addNumber',
        label: 'Add a digit',
        hint: 'Puts one digit after a random word, for sites that ask for one.',
        default: false,
      },
      { type: 'checkbox', id: 'uppercase', label: 'Uppercase (A–Z)', default: true },
      { type: 'checkbox', id: 'lowercase', label: 'Lowercase (a–z)', default: true },
      { type: 'checkbox', id: 'digits', label: 'Digits (0–9)', default: true },
      { type: 'checkbox', id: 'symbols', label: 'Symbols (!@#$…)', default: true },
      {
        type: 'checkbox',
        id: 'excludeAmbiguous',
        label: 'Exclude ambiguous',
        hint: 'Leaves out 0 O o 1 l I and |, which look alike.',
        default: false,
      },
      {
        type: 'checkbox',
        id: 'requireEachClass',
        label: 'Use every type',
        hint: 'Each password has at least one character of every type that is on.',
        default: true,
      },
    ],
    generate: (vals) => {
      if (vals['kind'] === 'words') {
        const phrases = generatePassphrases({
          words: Number(vals['words'] ?? 6),
          count: Number(vals['count'] ?? 5),
          separator: String(vals['separator'] ?? '-'),
          capitalize: Boolean(vals['capitalize']),
          addNumber: Boolean(vals['addNumber']),
        });
        if (!phrases.ok) return { ok: false, message: phrases.message };
        return {
          ok: true,
          items: phrases.items,
          metrics: [
            { label: 'Entropy', value: `${phrases.entropyBits.toFixed(1)} bits` },
            { label: 'Word list', value: `${phrases.poolSize.toLocaleString('en-US')} words` },
          ],
          warning:
            phrases.entropyBits < 70
              ? `Estimated entropy is ${phrases.entropyBits.toFixed(1)} bits. Use six or more words for a strong passphrase.`
              : undefined,
        };
      }
      const res = generatePasswords({
        length: Number(vals['length'] ?? 16),
        count: Number(vals['count'] ?? 5),
        uppercase: Boolean(vals['uppercase']),
        lowercase: Boolean(vals['lowercase']),
        digits: Boolean(vals['digits']),
        symbols: Boolean(vals['symbols']),
        excludeAmbiguous: Boolean(vals['excludeAmbiguous']),
        requireEachClass: Boolean(vals['requireEachClass']),
      });
      if (!res.ok) return { ok: false, message: res.message };
      return {
        ok: true,
        items: res.items,
        metrics: [
          { label: 'Entropy', value: `${res.entropyBits.toFixed(1)} bits` },
          { label: 'Pool size', value: `${res.poolSize} chars` },
        ],
        warning:
          res.entropyBits < 80
            ? `Estimated pool entropy is ${res.entropyBits.toFixed(1)} bits. Consider 14+ characters across multiple classes for strong passwords.`
            : undefined,
      };
    },
  };

  return <GenerateWorkspace config={config} />;
}
