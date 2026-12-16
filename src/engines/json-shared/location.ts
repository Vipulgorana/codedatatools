export interface TextLocation {
  offset: number;
  line: number;
  column: number;
}

/** Computes 1-based line (CRLF/LF/CR) and Unicode code-point column for a UTF-16 offset. */
export function textLocation(input: string, offset: number): TextLocation {
  let line = 1;
  let column = 1;
  const end = Math.min(offset, input.length);
  for (let n = 0; n < end; n++) {
    const c = input.charCodeAt(n);
    if (c === 13 || c === 10) {
      if (c === 13 && input.charCodeAt(n + 1) === 10) n++;
      line++;
      column = 1;
    } else {
      if ((input.codePointAt(n) ?? 0) > 0xffff) n++;
      column++;
    }
  }
  return { offset, line, column };
}
