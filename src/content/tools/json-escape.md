---
definition: Escape plain text for use inside a JSON string literal directly in your browser. JSON Escape converts double quotes, backslashes, line breaks, tabs, and ASCII control characters into valid RFC 8259 escape sequences without normalizing spacing or silently modifying your original text.
steps:
  - Paste raw text into Plain text input, upload a UTF-8 .txt or .json file, or click Sample.
  - Open Options if you want to wrap the result in surrounding double quotes, escape forward slashes (\/), or convert non-ASCII characters into \uXXXX escapes.
  - Click Escape JSON or press Ctrl/⌘+Enter. Optionally enable Auto-process on input (up to 512 KiB).
  - Copy the escaped string body (or quoted JSON string) or download it as .txt.
examples:
  - title: Escape quotes, backslashes and line breaks (string body)
    input: |
      Hello "Ada"
      Path: C:\logs\app.json
    note: Default output produces the inner JSON string content ready to paste between quotes.
  - title: Escape tabs and control characters cleanly
    input: "col1\tcol2\nline2"
    note: Literal tab and newline characters become \t and \n while UTF-8 characters remain readable unless Escape non-ASCII is enabled.
options:
  - name: Wrap output in double quotes
    description: Unchecked by default so output is the inner JSON string body. Enable to wrap the escaped output in surrounding "..." quotes as a complete JSON string value.
  - name: Escape non-ASCII as \uXXXX
    description: Unchecked by default. Enable when targeting legacy ASCII-only systems; astral Unicode characters become UTF-16 surrogate pairs (\udXXX\udYYY).
  - name: Escape forward slash (\/)
    description: Unchecked by default. Enable when embedding JSON inside HTML <script> tags where </ sequences should be avoided.
  - name: Auto-process on input
    description: Unchecked on first use. Escapes after a 300 ms pause for inputs up to 512 KiB.
errorReference:
  - code: INPUT_UNPAIRED_SURROGATE
    description: 'Warning (output still produced). Input text contains an unpaired UTF-16 surrogate, escaped as \uXXXX. Strictly compliant UTF-8 JSON interchange forbids lone surrogates.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 5 MiB limit (escaped strings can expand up to 6× input size when non-ASCII or control characters are converted).'
faq:
  - question: Does JSON Escape wrap the output in double quotes by default?
    answer: No. By default it outputs the string content without outer quotes so you can paste directly inside an existing JSON string literal. Check "Wrap output in double quotes" in Options when you need a standalone quoted JSON string value.
  - question: How does JSON Escape handle Windows (CRLF) vs. Unix (LF) line endings?
    answer: The escape engine writes each carriage return as \r and each line feed as \n, without normalizing line breaks. Note that CodeMirror normalizes multi-line editor text to LF (\n) on paste or file load, so multi-line text entered in the browser editor uses \n.
  - question: How does JSON escaping differ from JavaScript string escaping?
    answer: JSON (RFC 8259) is stricter than JavaScript strings. Single quotes do not need escaping (\' is invalid in JSON), and hex escapes (\xXX), octal escapes, and literal multi-line line breaks are forbidden—every escape uses JSON's exact short codes or \uXXXX.
  - question: What happens if I paste already-escaped JSON into JSON Escape?
    answer: It treats your input as literal plain text and escapes every backslash again (for example, \n becomes \\n). Use JSON Unescape to decode an already-escaped JSON string.
relatedGuideIds:
  - fix-invalid-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Common use cases

- Preparing multi-line prompts, SQL queries, shell scripts, HTML snippets, or Windows file paths to embed inside a JSON configuration file.
- Escaping text for APIs expecting a JSON string field without pulling out a browser console.
- Generating ASCII-safe `\uXXXX` sequences (including surrogate pairs for emoji) when legacy parsers expect pure ASCII JSON payloads.

## Encoding rules and edge cases

- **RFC 8259 §7 compliance:** Escapes `"`, `\`, `\b`, `\f`, `\n`, `\r`, `\t`, and C0 control characters `U+0000`–`U+001F` (`\u00xx`). Never emits invalid JSON escapes like `\'` or `\x20`.
- **Single-pass behavior:** Processes your input once without stripping leading/trailing spaces or guessing whether text was already escaped.
- **Unpaired UTF-16 surrogates:** Emits `\uXXXX` and raises an `INPUT_UNPAIRED_SURROGATE` warning noting the RFC 8259 UTF-8 interchange caveat.

## Common errors and troubleshooting

- **Every backslash is doubled:** The input was already escaped. `\n` typed as two characters becomes `\\n`. Decode it with [JSON Unescape](/json-unescape) first, or use it as it is.
- **The result fails when pasted as a complete JSON value:** The default output has no surrounding quotes. Turn on **Wrap output in double quotes**, or paste it between quotes that are already there.
- **A `</script>` sequence ends the script block early:** Turn on **Escape forward slash (\/)** so the output contains `<\/script>`, which decodes to the same text.
- **Unpaired surrogate warning (`INPUT_UNPAIRED_SURROGATE`):** Half of an emoji or other character is missing, often because the text was cut at a fixed length. Copy the text again from its source.

## Limits and resource protection

- **Local Web Worker execution:** Inputs above `128 KiB` run in a background Web Worker with **Cancel** and a `30 s` timeout. Your input is not uploaded to our servers.
- **5 MiB input cap:** Because escaping every control or non-ASCII character to `\uXXXX` expands text up to `6×`, input is capped at `5 MiB`, auto-process pauses above `512 KiB`, and outputs above `512 KiB` skip preview rendering while remaining copyable and downloadable.
- **Session cleanup:** Open **Options** → **Reset and discard undo history** to clear text and undo state.
