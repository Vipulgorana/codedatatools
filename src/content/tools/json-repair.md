---
definition: Conservatively repair common near-JSON syntax errors locally in your browser without guessing missing values or silently dropping errors. JSON Repair handles trailing commas, JavaScript comments, single-quoted strings, simple unquoted keys, Python True/False/None literals, and raw control characters inside strings, lists up to 50 changes with their line and column and reports the total, and revalidates output against strict RFC 8259 before presenting the result.
steps:
  - Paste malformed near-JSON into Malformed JSON input, upload a file, or click Sample.
  - Pick an Output format (2 spaces, 4 spaces, or Compact) in the toolbar (or Options on mobile).
  - Click Repair JSON or press Ctrl/⌘+Enter. Your original input stays intact in the left editor.
  - Inspect every change listed in the Changes / Notices panel (clicking any line jumps to that token). Optionally click **Apply repaired JSON to input** to replace the left editor (undoable with Ctrl/⌘+Z), or copy/download <name>.repaired.json directly.
examples:
  - title: Repair comments, unquoted keys, single quotes, Python literals and trailing commas
    input: |
      {
        // config comment
        service: 'billing',
        active: True,
        fallback: None,
        tags: ['api',],
      }
    note: Every heuristic replacement is listed with line and column so you can audit changes before exporting, and all output is revalidated as strict RFC 8259 JSON.
  - title: Keep valid JSON intact with 0 heuristic changes
    input: '{"id":90071992547409931234,"precision":1.00}'
    note: When input already obeys strict RFC 8259 syntax, formatting applies cleanly and reports REPAIR_NO_CHANGES instead of inventing fixes.
options:
  - name: Output format (2 spaces / 4 spaces / Compact)
    description: Controls formatting applied by the strict RFC 8259 revalidation pass once conservative repairs succeed.
  - name: Auto-process on input
    description: Off by default so you inspect fixes intentionally; enable in the toolbar to run automatically after a 300 ms pause up to 512 KiB.
errorReference:
  - code: REPAIR_APPLIED
    description: 'Warning (repaired output produced). Indicates heuristic changes ran; inspect the numbered Change log with line/column jumps before treating output as authoritative data.'
  - code: REPAIR_CHANGE
    description: 'Info detail entry identifying one applied fix (comment, trailing comma, single-quoted string, unquoted key, Python literal, control char, or outer space) and its exact location (first 50 shown inline).'
  - code: REPAIR_CHANGE_LIMIT
    description: 'Info notice shown when more than 50 repairs occurred; the first 50 entries render inline while per-line metadata tracking caps at 10,000 entries.'
  - code: REPAIR_NO_CHANGES
    description: 'Info notice indicating the input was already valid RFC 8259 JSON with zero repairs needed.'
  - code: REPAIR_AMBIGUOUS_SYNTAX
    description: 'Error (refused). Missing values, missing colons, missing commas, numbers starting with a dot or plus sign (.5, +1), or structural ambiguities where repairing would require guessing user intent.'
  - code: REPAIR_UNSUPPORTED_CONSTRUCT
    description: 'Error (refused). Constructs such as NaN, Infinity, undefined, hex literals (0x10), and numbers with a leading zero (01) or a trailing dot (1.) cannot be converted cleanly without changing meaning.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning (repaired output still valid). Duplicate object keys stay in original order.'
  - code: OUTPUT_TOO_LARGE
    description: 'Repaired output exceeds the 10 MiB cap.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 5 MiB limit and was not processed.'
  - code: INPUT_TOO_DEEP
    description: 'Container nesting exceeds the 2,500-level limit.'
  - code: INPUT_INVALID_UNICODE
    description: 'String contains a broken (unpaired) UTF-16 surrogate.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'Unexpected token.'
  - code: JSON_UNEXPECTED_END
    description: 'Missing closing quotes, braces, brackets, or value before EOF.'
  - code: JSON_TRAILING_COMMA
    description: 'Trailing comma could not be resolved cleanly.'
  - code: JSON_MISSING_COMMA
    description: 'Ambiguous missing comma between items.'
  - code: JSON_MISSING_COLON
    description: 'Missing colon after object key.'
  - code: JSON_EXPECTED_KEY
    description: 'Unsupported key token that cannot be converted into a string key safely.'
  - code: JSON_INVALID_NUMBER
    description: 'Non-RFC 8259 number literal.'
  - code: JSON_INVALID_ESCAPE
    description: 'Unsupported escape sequence (such as \\xXX or \\a) where the intended Unicode value is ambiguous.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'Control character inside string quotes.'
  - code: JSON_UNTERMINATED_STRING
    description: 'String opened without a matching closing quote.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'Unterminated block comment (/* ... without */).'
  - code: JSON_TRAILING_CONTENT
    description: 'Multiple top-level values or NDJSON lines cannot be repaired into a single JSON root without structural rewriting.'
faq:
  - question: How is JSON Repair different from JSON Validator?
    answer: JSON Validator checks strict RFC 8259 syntax cleanly without altering tokens. JSON Repair applies heuristic fixes to known near-JSON mistakes, reports how many changes it made and lists the first 50, and revalidates the result against strict RFC 8259—always distinguishing repaired output from valid original input.
  - question: Which syntax errors are NOT repaired automatically?
    answer: 'Anything ambiguous or value-inventing is rejected cleanly: missing values ({"a": }), missing commas or colons, unclosed quotes or brackets, multiple JSON documents (NDJSON), NaN, Infinity, undefined, and non-standard numeric spellings such as hex (0x10) or bare decimals (.5).'
  - question: Does JSON Repair overwrite my original text?
    answer: Never. Your input remains untouched in Malformed JSON input with full CodeMirror undo/redo and session reset, while repaired text appears separately in the read-only Repaired JSON panel.
  - question: Never use repaired JSON silently in automated pipelines—why?
    answer: Because heuristic syntax conversion can reinterpret comments or near-JSON notations, human review of the per-line change log is essential before feeding repaired payloads into production systems.
relatedGuideIds:
  - fix-invalid-json
  - json-minification
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Supported repairs vs. explicit rejections

- **Supported deterministic repairs:** Trailing commas before `}` or `]`, `//` and `/* ... */` comments, single-quoted `'...'` strings/keys, unquoted identifier keys (`foo:`), Python `True` / `False` / `None`, raw C0 control characters inside strings, and outer NBSP whitespace.
- **Rejected without guessing:** Empty missing values (`{"a": }`), missing colons/commas, unclosed strings or containers, `NaN`, `Infinity`, `undefined`, hex/octal/leading-zero/bare-decimal numbers, unsupported `\x` escapes, and multi-root NDJSON streams.

## Common errors and troubleshooting

- **"Missing comma or unexpected token" in a line that has its commas (`REPAIR_AMBIGUOUS_SYNTAX`):** Look for an unescaped quote just before the reported column. In `'it's'` or `"5" wide"` the string ends early. Escape the inner quote with a backslash.
- **Curly quotes are refused:** Word processors and chat apps can turn `"` into `“` and `”`. Replace them with straight quotes. They are not converted automatically because they can also be part of the text.
- **Extra text around the JSON:** A trailing semicolon, a `callback(...)` wrapper or a second document after the first is refused. Delete the extra text, or repair each document separately.
- **Cut-off input (`JSON_UNEXPECTED_END`, `JSON_UNTERMINATED_STRING`):** The end of a truncated response is unknown, so brackets and quotes are not added. Get the complete document again.
- **No repairs are listed, yet a file path is wrong:** `"C:\new\temp"` is valid JSON in which `\n` is a line break and `\t` is a tab. Write `"C:\\new\\temp"` instead.

## Limits and resource protection

- **Local Web Worker repair & revalidation:** Inputs larger than `128 KiB` run in a Web Worker with **Cancel** and a `30 s` timeout, ending with a strict `scanJson` pass before emitting output.
- **Application caps:** Input is capped at `5 MiB`, nesting at `2,500` levels, repaired output at `10 MiB`, per-line detail tracking at `10,000` repairs, and inline displayed change items at `50` (`REPAIR_CHANGE_LIMIT` summarizes overflow). Outputs above `512 KiB` skip preview rendering while staying downloadable.
- **Session clear:** Open **Options** → **Reset and discard undo history** to clear input, repaired output, change logs, and undo state.
