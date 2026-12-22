---
definition: Compare two JSON documents structurally in your browser to find added, removed, changed, and unchanged paths. JSON Diff parses both sides without sorting objects implicitly, supports toggling key-order sensitivity and numeric equivalence (1.0 vs 1), pairs duplicate keys deterministically, and provides keyboard-friendly diff navigation without relying on color alone.
steps:
  - Paste or upload the original document in Left JSON (Original) and the updated document in Right JSON (Modified), or click Sample pair.
  - Choose whether Numbers compare by Exact text (1.0 != 1) or Numeric value (1.0 == 1), and whether to Ignore key order (default on).
  - Click Compare JSON to run the structural diff.
  - Review the summary counts and use Previous diff / Next diff to step through differences, or check Show unchanged to inspect matching fields.
examples:
  - title: Structural diff ignoring object key reordering
    input: '{"left":"{\"a\":1,\"b\":2,\"tags\":[\"v1\"]}","right":"{\"b\":3,\"a\":1,\"tags\":[\"v1\",\"v2\"],\"ok\":true}"}'
    note: Reordered keys ("a" and "b") still match by name when Ignore key order is enabled, while value edits and new array items are itemized by JSONPath.
  - title: Distinguish exact numeric spelling from mathematical equality
    input: '{"left":"{\"total\":1.00,\"id\":90071992547409931234}","right":"{\"total\":1,\"id\":90071992547409920000}"}'
    note: Exact-text mode flags 1.00 vs 1 as changed; both modes distinguish large integers beyond JavaScript's 53-bit precision limit cleanly.
options:
  - name: Numbers (Exact text vs Numeric value)
    description: Exact text (default) compares raw numeric tokens character-for-character (1.0 differs from 1). Numeric value treats mathematically equal decimal forms like 1.00, 1, 1e0, and -0/0 as equal using exact digit normalization without floating-point rounding.
  - name: Ignore key order
    description: Checked by default so objects match members by key name regardless of position. Uncheck to flag positional mismatches as removed/added when strict member ordering matters.
  - name: Show unchanged
    description: Unchecked by default to focus on differences. Check to include matching unchanged (= Same) entries inline.
  - name: Auto-compare
    description: Unchecked on first visit. Automatically compares after a 300 ms typing pause when enabled.
errorReference:
  - code: DIFF_LEFT_INVALID
    description: 'Left JSON failed strict RFC 8259 syntax validation at the reported line and column.'
  - code: DIFF_RIGHT_INVALID
    description: 'Right JSON failed strict RFC 8259 syntax validation at the reported line and column.'
  - code: DIFF_OUTPUT_TRUNCATED
    description: 'Warning (comparison still shown). Output stopped at 25,000 entries to prevent browser slowdown on massive diffs.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning (comparison still produced). Duplicate object keys are paired by occurrence order (for example, key vs key (2)) with an explicit warning.'
  - code: INPUT_TOO_COMPLEX
    description: 'One side exceeds the 200,000-node AST cap.'
  - code: INPUT_TOO_DEEP
    description: 'One side exceeds the 1,000-level nesting limit.'
  - code: INPUT_TOO_LARGE
    description: 'Combined inputs exceed the 10 MiB limit and were not compared.'
  - code: INPUT_INVALID_UNICODE
    description: 'One side contains a broken (unpaired) UTF-16 surrogate.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'Unexpected character or unsupported space outside string quotes.'
  - code: JSON_UNEXPECTED_END
    description: 'Input ended before completing a value, object, or array.'
  - code: JSON_TRAILING_COMMA
    description: 'Trailing comma directly before } or ].'
  - code: JSON_MISSING_COMMA
    description: 'Missing comma between array items or object entries.'
  - code: JSON_MISSING_COLON
    description: 'Missing colon between an object key and its value.'
  - code: JSON_EXPECTED_KEY
    description: 'Object keys must use double quotes.'
  - code: JSON_INVALID_NUMBER
    description: 'Invalid RFC 8259 number literal.'
  - code: JSON_INVALID_ESCAPE
    description: 'Invalid backslash escape sequence.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'Unescaped ASCII control character inside a string.'
  - code: JSON_UNTERMINATED_STRING
    description: 'Missing closing quote on a string literal.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'Standard JSON forbids comments.'
  - code: JSON_TRAILING_CONTENT
    description: 'Extra content after the first complete JSON root value.'
faq:
  - question: How does JSON Diff compare objects, arrays, and duplicate keys?
    answer: By default, object members match by decoded key name regardless of key order (disable "Ignore key order" to require matching positions). Arrays are compared element-by-element at each index ([0], [1], ...). Duplicate keys inside the same object pair deterministically by occurrence index (key, then key (2)) with a warning.
  - question: Why does JSON Diff offer two numeric comparison modes?
    answer: Some APIs preserve raw number formatting (such as currency strings "1.00" vs "1"), while others treat 1.00 and 1 as identical. Choosing between Exact text and Numeric value lets you enforce whichever rule your system expects without losing precision on 64-bit IDs.
  - question: Does JSON Diff rely solely on color to indicate added, removed, or changed paths?
    answer: No. Every diff entry renders explicit text badges (+ Added, - Removed, ~ Changed, = Same), explicit Left/Right labels, summary counts, and Previous/Next step controls.
  - question: How are large diffs protected from slow O(n^2) comparisons?
    answer: Object comparisons use O(n) key maps, array comparisons run linearly by index, depth caps at 1,000 levels, nodes cap at 200,000 per side, output entries cap at 25,000, and combined payloads over 128 KiB run in a cancellable Web Worker with a 30 s timeout.
relatedGuideIds:
  - fix-invalid-json
  - json-minification
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Comparison semantics at a glance

- **Object key order:** Ignored by default (`Ignore key order` checked); unchecking flags positional mismatches explicitly.
- **Array comparison:** Compared by index (`[0]`, `[1]`, …); appended or trailing elements appear as `+ Added` or `- Removed`.
- **Duplicate keys:** Never silently overwritten; both occurrences are kept and compared in order with a `JSON_DUPLICATE_KEY` warning.
- **Numeric precision:** Large numbers such as `90071992547409931234` vs `90071992547409920000` are never converted to 53-bit IEEE-754 floats, so both numeric modes compare all significant digits accurately.

## Common errors and troubleshooting

- **Most of an array is reported as changed:** Items are compared by position. One item inserted at the start shifts every later index, so `[1,2,3]` against `[0,1,2,3]` gives three changes and one addition. Sort both arrays the same way first if their order has no meaning.
- **Identical objects differ:** **Ignore key order** is probably unchecked. With it off, a member in another position is listed as removed and added again.
- **`1.0` and `1` are flagged:** Set **Numbers** to numeric value. The string `"1"` and the number `1` still differ in that mode, because their types differ.
- **"Left JSON:" or "Right JSON:" before an error (`DIFF_LEFT_INVALID`, `DIFF_RIGHT_INVALID`):** That side is not valid JSON, and the line and column belong to that side. An empty side counts as invalid too.

## Limits and resource protection

- **Local Web Worker execution:** Combined inputs larger than `128 KiB` run in a local Web Worker with **Cancel** and a `30 s` timeout.
- **Application caps:** Combined input stops at `10 MiB`, nesting depth at `1,000` levels, AST nodes at `200,000` per side, and displayed diff rows at `25,000` (`DIFF_OUTPUT_TRUNCATED` warning when exceeded).
- **Session clear:** Click **Reset** to clear both editors and the diff report cleanly.
