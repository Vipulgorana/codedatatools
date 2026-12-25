import {
  generateRandomStrings,
  RANDOM_STRING_MAX_COUNT,
  RANDOM_STRING_MAX_LENGTH,
  RANDOM_STRING_MIN_LENGTH,
  type CharsetPreset,
} from '../../engines/random-string-generate';
import { GenerateWorkspace, type GenerateWorkspaceConfig } from './GenerateWorkspace';

export function RandomStringGenerator({ name }: { name: string; sample: string; slug: string }) {
  const config: GenerateWorkspaceConfig = {
    toolName: name,
    processLabel: 'New strings',
    processIcon: 'shuffle',
    outputLabel: 'Random strings',
    downloadName: 'random-strings.txt',
    securityNote: 'For a secret key, aim for a strength of 128 bits or more.',
    isShown: (id, values) => id !== 'customCharset' || values['preset'] === 'custom',
    options: [
      {
        type: 'select',
        id: 'preset',
        label: 'Characters',
        default: 'alphanumeric',
        choices: [
          { value: 'alphanumeric', label: 'Alphanumeric (A–Z, a–z, 0–9)' },
          { value: 'base64url', label: 'URL-safe tokens (A–Z, a–z, 0–9, -_)' },
          { value: 'hex', label: 'Hexadecimal lowercase (0–9, a–f)' },
          { value: 'hex-upper', label: 'Hexadecimal uppercase (0–9, A–F)' },
          { value: 'lowercase', label: 'Lowercase letters (a–z)' },
          { value: 'digits', label: 'Digits only (0–9)' },
          { value: 'custom', label: 'Custom alphabet' },
        ],
      },
      {
        type: 'number',
        id: 'length',
        label: 'Length',
        default: 32,
        min: RANDOM_STRING_MIN_LENGTH,
        max: RANDOM_STRING_MAX_LENGTH,
      },
      {
        type: 'number',
        id: 'count',
        label: 'Count',
        default: 5,
        min: 1,
        max: RANDOM_STRING_MAX_COUNT,
      },
      {
        type: 'text',
        id: 'customCharset',
        label: 'Custom alphabet',
        hint: 'A character that you type twice counts once.',
        default: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
        placeholder: 'Enter unique characters…',
      },
    ],
    generate: (vals) => {
      const res = generateRandomStrings({
        preset: String(vals['preset'] ?? 'alphanumeric') as CharsetPreset,
        customCharset: String(vals['customCharset'] ?? ''),
        length: Number(vals['length'] ?? 32),
        count: Number(vals['count'] ?? 5),
      });
      if (!res.ok) return { ok: false, message: res.message };
      return {
        ok: true,
        items: res.items,
        metrics: [{ label: 'Strength', value: `${res.entropyBits.toFixed(1)} bits` }],
        warning: res.lowEntropyWarning
          ? 'This is below 128 bits, which is too little for a secret key. Make the strings longer or allow more characters.'
          : undefined,
      };
    },
  };

  return <GenerateWorkspace config={config} />;
}
