---
definition: Convert a JSON array of objects (or a single JSON object) to RFC 4180 CSV locally in your browser. JSON to CSV builds columns in first-appearance key order, flattens nested objects with dot paths or preserves them as JSON strings, keeps large integers exact, and warns before spreadsheet formula prefixes are exported.
steps:
  - Paste a JSON array of objects (or a single object) into Input JSON, upload a .json or UTF-8 .txt file, or click Sample.
  - Pick your Delimiter (Comma, Semicolon, or Tab) in the toolbar (or under Options on smaller screens), and set nested object flattening or spreadsheet formula protection if needed.
  - Click Convert to CSV or press Ctrl/⌘+Enter.
  - Inspect any formula-prefix or duplicate-key warnings, then use Copy or Download (<name>.csv or output.csv).
examples:
  - title: Flatten heterogeneous objects into aligned CSV columns
    input: '[{"id":1,"user":{"name":"Ada, \"Creator\"","city":"London"},"active":true},{"id":2,"user":{"name":"Grace"},"role":"admin"}]'
    note: Columns appear in first-appearance order and missing fields stay empty; embedded commas, quotes, and line breaks follow RFC 4180 escaping.
  - title: Preserve large integers and negative zero without rounding
    input: '[{"order":"ORD-1","total":1.00,"id":90071992547409931234,"delta":-0}]'
    note: Numeric tokens are emitted verbatim rather than rounded through JavaScript Number conversion.
options:
  - name: Delimiter (Comma / Semicolon / Tab)
    description: Sets the field separator between cells. Comma (RFC 4180) is the default; Semicolon suits European Excel locales; Tab exports TSV-compatible lines.
  - name: Nested objects
    description: Choose "Flatten with dot paths" (default, e.g. user.name) or "Keep compact JSON string". Arrays inside rows are always serialized as compact JSON strings.
  - name: Include header row
    description: Checked by default to emit the column header names as the first row.
  - name: Prefix formula cells (=, +, -, @) with '
    description: Unchecked by default so numeric values like -0 or literal values stay untouched. Enable to prepend a leading apostrophe before any cell starting with =, +, -, @, tab, or CR before opening the CSV in spreadsheet applications.
  - name: Auto-process on input
    description: Off on first visit. Converts automatically after a 300 ms typing pause up to 512 KiB.
errorReference:
  - code: CSV_UNSUPPORTED_SHAPE
    description: 'Input was an empty array, top-level scalar, or array containing non-object items. Supply an array of objects or a single object.'
  - code: CSV_FORMULA_INJECTION
    description: 'Warning (CSV still produced). A header or cell starts with =, +, -, @, tab, or CR, which spreadsheets may interpret as a formula. Review or enable formula prefixing in Options.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning (CSV still produced). Repeated keys in the same object are kept as distinct numbered columns (such as key (2)) instead of overwriting each other.'
  - code: OUTPUT_TOO_LARGE
    description: 'Generated CSV exceeds the 20 MiB output limit or the 5,000-column cap.'
  - code: INPUT_TOO_COMPLEX
    description: 'JSON AST exceeds the 2,000,000-node limit.'
  - code: INPUT_TOO_DEEP
    description: 'JSON nesting exceeds the 2,500-level converter limit.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB limit and was not processed.'
  - code: INPUT_INVALID_UNICODE
    description: 'Input contains a broken (unpaired) UTF-16 surrogate.'
  - code: INPUT_INVALID_UTF8
    description: 'Uploaded file contains invalid UTF-8 bytes.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'Unexpected token or non-standard outer space outside string literals.'
  - code: JSON_UNEXPECTED_END
    description: 'Input ended before finishing a value, object, or array.'
  - code: JSON_TRAILING_COMMA
    description: 'Comma directly before } or ].'
  - code: JSON_MISSING_COMMA
    description: 'Missing , between array items or object entries.'
  - code: JSON_MISSING_COLON
    description: 'Missing : between an object key and its value.'
  - code: JSON_EXPECTED_KEY
    description: 'Object keys must use double quotes.'
  - code: JSON_INVALID_NUMBER
    description: 'Invalid JSON number syntax.'
  - code: JSON_INVALID_ESCAPE
    description: 'Invalid backslash escape sequence inside a string.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'Unescaped ASCII control character inside quotes.'
  - code: JSON_UNTERMINATED_STRING
    description: 'Missing closing quote on a string literal.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'Standard JSON does not allow // or /* ... */ comments.'
  - code: JSON_TRAILING_CONTENT
    description: 'Extra data after the first complete JSON root value.'
faq:
  - question: What happens to nested objects and arrays in JSON to CSV?
    answer: By default, nested non-empty objects flatten using dot paths (for example, user.city), and arrays inside rows serialize as compact JSON strings (like ["a","b"]). You can switch nested objects to compact JSON strings in Options.
  - question: Does JSON to CSV distinguish null from an empty string or missing key?
    answer: No—plain CSV has no null or undefined types. Both JSON null values, empty strings, and omitted object keys appear as empty CSV cells.
  - question: Why does the tool warn about =, +, -, or @ at the start of a cell?
    answer: Spreadsheet tools such as Microsoft Excel and Google Sheets can evaluate cells beginning with =, +, -, or @ as formulas (CSV/formula injection). The converter keeps your values exact by default, raises a warning, and offers a one-click option to prefix those cells with a leading apostrophe (').
  - question: Can a top-level list of primitives like [1, 2, 3] be converted?
    answer: No. CSV tables require named fields or rows of records; supply an array of objects or a single object.
relatedGuideIds:
  - json-minification
  - fix-invalid-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Common use cases

- Exporting REST API JSON arrays into spreadsheet-ready RFC 4180 CSV or semicolon-separated sheets.
- Flattening log payloads and event objects into columns without losing full 64-bit numeric IDs or string formatting.

## Mapping rules and lossy conversions

- **First-appearance headers:** Union columns appear in exact encounter order—numeric keys like `"10"` stay before `"2"`.
- **Nulls and types:** Plain CSV stores text only; `null`, empty strings, and missing fields all become empty cells, and numbers/booleans are no longer type-tagged once parsed into spreadsheets unless preserved as text.
- **Duplicate keys:** Rather than silently dropping repeated members, JSON to CSV warns with `JSON_DUPLICATE_KEY` and emits disambiguated columns (`key (2)`).

## Common errors and troubleshooting

- **All records end up in one cell:** The array is inside another object, as in `{"items":[...]}`, so the outer object becomes the only row. Paste just the array.
- **Array of values or of arrays refused (`CSV_UNSUPPORTED_SHAPE`):** `[1,2]` and `[[1,2],[3,4]]` have no field names. Turn each item into an object, such as `{"value":1}`.
- **One JSON object per line refused (`JSON_TRAILING_CONTENT`):** Put commas between the lines and wrap them in `[` and `]`.
- **Negative numbers begin with an apostrophe:** The formula prefix option also applies to values such as `-5`. Turn it off when the file is meant for another program instead of a spreadsheet.
- **`007` opens as `7`:** The CSV contains `007`, but the spreadsheet read the column as numbers. Import that column as text.

## Limits and resource protection

- **Local Web Worker conversion:** Inputs above `128 KiB` run in a local Web Worker with **Cancel** and a `30 s` timeout.
- **Application caps:** Input is capped at `10 MiB`, nesting at `2,500` levels, AST nodes at `2,000,000`, columns at `5,000`, and generated CSV output at `20 MiB`. Outputs above `512 KiB` skip preview rendering while staying downloadable.
- **Session clear:** Open **Options** → **Reset and discard undo history** to clear editor text and output.
