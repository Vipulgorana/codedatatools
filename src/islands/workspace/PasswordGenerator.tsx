import {
  generatePasswords,
  PASSWORD_MAX_COUNT,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '../../engines/password-generate';
import { GenerateWorkspace, type GenerateWorkspaceConfig } from './GenerateWorkspace';

export function PasswordGenerator({ name }: { name: string; sample: string; slug: string }) {
  const config: GenerateWorkspaceConfig = {
    toolName: name,
    processLabel: 'Regenerate Passwords',
    processIcon: 'password',
    outputLabel: 'Generated passwords',
    downloadName: 'passwords.txt',
    securityNote:
      'Uses Web Crypto (crypto.getRandomValues) with unbiased rejection sampling. Passwords stay only in active memory and are never saved or sent.',
    options: [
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
