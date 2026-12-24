import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { utf8ByteLength } from '../../workspace/utf8';
import { textLocation } from '../json-shared/location';
import { parseToml, TOML_CODES, type TomlValue } from '../toml-shared/parse';

export const TOML_TO_JSON_CODES = [
  ...TOML_CODES,
  'TOML_EMPTY_INPUT',
  'TOML_NOT_IN_JSON',
  'TOML_LARGE_INTEGER',
  'INPUT_TOO_LARGE',
] as const;
export const TOML_HARD_BYTES = 5 * 1024 * 1024;

export interface TomlToJsonOptions {
  indent?: '2' | '4' | 'tab' | 'none';
}

const INDENTS = { '2': '  ', '4': '    ', tab: '\t', none: '' };

export const engine: Engine<TomlToJsonOptions | undefined> = (input, options): EngineResult => {
  const fail = (code: (typeof TOML_TO_JSON_CODES)[number], message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  if (utf8ByteLength(input) > TOML_HARD_BYTES)
    return fail('INPUT_TOO_LARGE', `The file is larger than ${formatBytes(TOML_HARD_BYTES)}.`);
  if (input.trim() === '') return fail('TOML_EMPTY_INPUT', 'Enter TOML to convert.');
  const parsed = parseToml(input);
  if (!parsed.ok) return parsed;

  const unit = INDENTS[options?.indent ?? '2'];
  const line = unit && '\n';
  const diagnostics: Diagnostic[] = [];
  let large = false;
  const list = (items: string[], open: string, close: string, pad: string) =>
    items.length
      ? open + line + items.map((i) => pad + unit + i).join(`,${line}`) + line + pad + close
      : open + close;
  const write = (value: TomlValue, pad: string): string => {
    const inner = pad + unit;
    switch (value.kind) {
      case 'table':
        return list(
          Array.from(
            value.entries,
            ([k, v]) => `${JSON.stringify(k)}:${unit && ' '}${write(v, inner)}`,
          ),
          '{',
          '}',
          pad,
        );
      case 'array':
        return list(
          value.items.map((item) => write(item, inner)),
          '[',
          ']',
          pad,
        );
      case 'integer':
        if (!large && !Number.isSafeInteger(Number(value.value))) {
          large = true;
          diagnostics.push({
            severity: 'info',
            code: 'TOML_LARGE_INTEGER',
            message: `${value.value} is written exactly, but JavaScript and some other JSON parsers round whole numbers above 9,007,199,254,740,991.`,
            ...textLocation(input, value.offset),
          });
        }
        return String(value.value);
      case 'float':
        if (!/\d/.test(value.text)) {
          if (diagnostics.length < 20)
            diagnostics.push({
              severity: 'warning',
              code: 'TOML_NOT_IN_JSON',
              message: `JSON has no number for ${value.text}, so it became null.`,
              ...textLocation(input, value.offset),
            });
          return 'null';
        }
        return value.text;
      default:
        return JSON.stringify(value.value);
    }
  };
  return { ok: true, output: write(parsed.root, ''), diagnostics };
};
