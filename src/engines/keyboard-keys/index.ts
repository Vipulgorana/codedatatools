import type { Engine, EngineResult } from '../../workspace/contracts';

export const KEYBOARD_CODES = ['KEY_EMPTY_INPUT', 'KEY_UNKNOWN'] as const;

export interface Key {
  /** `KeyboardEvent.code`: the place on the keyboard, whatever the layout. */
  code: string;
  label: string;
}

const row = (spec: string): Key[] =>
  spec.split(' ').map((part) => {
    const [code = '', label = code] = part.split(':');
    return { code, label: label.replaceAll('_', ' ') };
  });

const letters = (text: string) => [...text].map((c) => `Key${c}:${c}`).join(' ');

/** A common US layout with a number pad. */
export const ROWS: readonly (readonly Key[])[] = [
  row('Escape:Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12'),
  row(
    'Backquote:` Digit1:1 Digit2:2 Digit3:3 Digit4:4 Digit5:5 Digit6:6 Digit7:7 Digit8:8 Digit9:9 Digit0:0 Minus:- Equal:= Backspace',
  ),
  row(`Tab ${letters('QWERTYUIOP')} BracketLeft:[ BracketRight:] Backslash:\\`),
  row(`CapsLock:Caps_Lock ${letters('ASDFGHJKL')} Semicolon:; Quote:' Enter`),
  row(`ShiftLeft:Left_Shift ${letters('ZXCVBNM')} Comma:, Period:. Slash:/ ShiftRight:Right_Shift`),
  row(
    'ControlLeft:Left_Ctrl MetaLeft:Left_Meta AltLeft:Left_Alt Space AltRight:Right_Alt MetaRight:Right_Meta ContextMenu:Menu ControlRight:Right_Ctrl',
  ),
  row(
    'PrintScreen:Print_Screen ScrollLock:Scroll_Lock Pause Insert Home PageUp:Page_Up Delete End PageDown:Page_Down ArrowUp:Up ArrowLeft:Left ArrowDown:Down ArrowRight:Right',
  ),
  row(
    'NumLock:Num_Lock NumpadDivide:Num_/ NumpadMultiply:Num_* NumpadSubtract:Num_- NumpadAdd:Num_+ NumpadEnter:Num_Enter NumpadDecimal:Num_. Numpad0:Num_0 Numpad1:Num_1 Numpad2:Num_2 Numpad3:Num_3 Numpad4:Num_4 Numpad5:Num_5 Numpad6:Num_6 Numpad7:Num_7 Numpad8:Num_8 Numpad9:Num_9',
  ),
];

/** Input: a key code such as `KeyA`. */
export const engine: Engine = (input): EngineResult => {
  const code = input.trim();
  const found = ROWS.flat().find((k) => k.code.toLowerCase() === code.toLowerCase());
  if (!found)
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: code === '' ? 'KEY_EMPTY_INPUT' : 'KEY_UNKNOWN',
          message:
            code === '' ? 'Enter a key code.' : 'This key code is not on the drawn keyboard.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  return { ok: true, output: `${found.code}: ${found.label}`, diagnostics: [] };
};
