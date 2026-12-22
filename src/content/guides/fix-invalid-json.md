---
title: How to locate and fix invalid JSON
description: Use one-based line and Unicode code-point column diagnostics to resolve common RFC 8259 JSON syntax errors quickly.
datePublished: 2026-12-15
dateModified: 2026-12-22
status: published
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
relatedToolIds: [json-validator, json-repair, json-formatter, json-minifier]
---

Strict JSON validators stop at the first syntax failure because one misplaced quote or delimiter shifts how the rest of the document parses. Fixing errors from top to bottom avoids chasing cascading false positives.

## Reading error positions

Diagnostics report a **1-based line number** (counting `\n`, `\r\n` and `\r`) and a **1-based Unicode code-point column** so emoji and non-BMP characters count as one column rather than two UTF-16 code units. Use the **Jump** button in the error banner to move the editor cursor straight to the reported offset.

## Common RFC 8259 syntax fixes

- **Trailing commas (`JSON_TRAILING_COMMA`):** Remove the comma after the last property or array item before `}` or `]`, or use the explicit undoable fix button when offered.
- **Unquoted or single-quoted keys (`JSON_EXPECTED_KEY`):** JSON requires double quotes around every object member name and string value.
- **Missing colons or commas (`JSON_MISSING_COLON`, `JSON_MISSING_COMMA`):** Check the previous line for a missing `:` after a key or `,` between entries.
- **Comments and non-standard numbers (`JSON_COMMENT_NOT_ALLOWED`, `JSON_INVALID_NUMBER`):** Strip `//` or `/* ... */` comments, leading zeros (`01`), `+` signs, `NaN` and `Infinity`.
- **Unescaped strings (`JSON_CONTROL_CHARACTER_IN_STRING`, `JSON_INVALID_ESCAPE`):** Replace literal newlines/tabs inside strings with `\n`/`\t` and escape backslashes as `\\`.

## References

- [RFC 8259: The JavaScript Object Notation (JSON) Data Interchange Format](https://datatracker.ietf.org/doc/html/rfc8259)
