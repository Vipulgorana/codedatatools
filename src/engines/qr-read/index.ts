import type { Engine, EngineResult } from '../../workspace/contracts';

export const QR_READ_CODES = ['QRREAD_EMPTY_INPUT'] as const;

export interface QrReadData {
  kind: 'Web address' | 'Wi-Fi network' | 'Contact' | 'E-mail' | 'Phone number' | 'Text';
  rows: { id: string; label: string; value: string }[];
}

/** Says what the text of a QR code is. It never opens anything. */
export const engine: Engine = (input): EngineResult => {
  if (input === '')
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'QRREAD_EMPTY_INPUT',
          message: 'The code holds no text.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  let kind: QrReadData['kind'] = 'Text';
  const extra: QrReadData['rows'] = [];
  if (/^https?:\/\/\S+$/i.test(input)) {
    kind = 'Web address';
    try {
      extra.push({ id: 'host', label: 'Site', value: new URL(input).hostname });
    } catch {
      kind = 'Text';
    }
  } else if (/^WIFI:/i.test(input)) {
    kind = 'Wi-Fi network';
    // Fields end with `;`, and a backslash keeps the next character as it is.
    const fields = input.slice(5).match(/(?:\\.|[^;])+/g) ?? [];
    for (const field of fields) {
      const value = field.slice(2).replace(/\\(.)/g, '$1');
      if (field.startsWith('S:')) extra.push({ id: 'ssid', label: 'Network name', value });
      if (field.startsWith('P:')) extra.push({ id: 'password', label: 'Password', value });
      if (field.startsWith('T:')) extra.push({ id: 'security', label: 'Security', value });
    }
  } else if (/^(BEGIN:VCARD|MECARD:)/i.test(input)) kind = 'Contact';
  else if (/^mailto:/i.test(input)) kind = 'E-mail';
  else if (/^tel:/i.test(input)) kind = 'Phone number';
  const rows = [
    { id: 'kind', label: 'Kind', value: kind },
    ...extra,
    { id: 'text', label: 'Full text', value: input },
  ];
  return {
    ok: true,
    output: rows.map((r) => `${r.label}: ${r.value}`).join('\n'),
    data: { kind, rows } satisfies QrReadData,
    diagnostics: [],
  };
};
