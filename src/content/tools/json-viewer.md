---
definition: View and explore a JSON file locally in your browser as a searchable, collapsible tree. JSON Viewer renders objects and arrays hierarchically with keyboard navigation, keeps duplicate keys and large numbers intact, limits active DOM rows on large files for responsiveness, and copies exact JSONPath addresses with one click.
steps:
  - Paste JSON into Input JSON, upload a .json or UTF-8 .txt file, or click Sample.
  - Click View JSON Tree or press Ctrl/⌘+Enter to build the interactive tree.
  - Expand or collapse branches by clicking or using Arrow keys, or filter matching keys, values, and paths from the search box.
  - Select any node and click Copy path or Copy value from the inspector bar. Copy value on an object or array copies everything inside it.
examples:
  - title: Inspect nested objects, arrays and big integers in tree view
    input: '{"service":"catalog","items":[{"id":90071992547409931234,"price":1.00,"active":true}]}'
    note: Numeric tokens remain verbatim rather than rounding through JavaScript Number objects, and every node shows its RFC 9535 JSONPath.
  - title: Keep duplicate keys visible inside the same object
    input: '{"env":"staging","\\u0065nv":"production"}'
    note: Both members render in order with an explicit duplicate indicator and a JSON_DUPLICATE_KEY warning.
options:
  - name: Filter JSON tree
    description: Filters keys, primitive values, and JSONPath expressions across expanded or deeply nested branches while keeping matching parent paths visible.
  - name: Auto-process on input
    description: Off by default. When enabled, rebuilds the tree automatically after a 300 ms typing pause up to 512 KiB.
errorReference:
  - code: INPUT_TOO_COMPLEX
    description: 'Document exceeds the 500,000-node viewer limit.'
  - code: INPUT_TOO_DEEP
    description: 'Nesting depth exceeds the 2,500-level viewer limit.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB limit and was not processed.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning (tree still built). Repeated member names stay visible in original order and are badged as duplicates.'
  - code: INPUT_INVALID_UNICODE
    description: 'Input contains a broken (unpaired) UTF-16 surrogate.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'Unexpected token or unsupported whitespace outside strings.'
  - code: JSON_UNEXPECTED_END
    description: 'Input ended before completing a value, }, or ].'
  - code: JSON_TRAILING_COMMA
    description: 'Trailing comma directly before } or ].'
  - code: JSON_MISSING_COMMA
    description: 'Missing comma between array items or object entries.'
  - code: JSON_MISSING_COLON
    description: 'Missing colon after an object key.'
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
  - question: How do I view a large JSON file locally without freezing my browser?
    answer: Upload your .json file directly using the Upload button. Files over 128 KiB parse in a background Web Worker, and the tree renders only currently expanded nodes in bounded batches of 500 rows at a time so the browser DOM never grows unboundedly.
  - question: What path syntax does Copy path produce?
    answer: Copy path generates standard JSONPath expressions starting with $ (for example, $.items[0].price or $["weird key"] for keys with spaces, digits, or punctuation).
  - question: Does JSON Viewer modify or round large numbers like 90071992547409931234?
    answer: No. Tree nodes store exact source number text directly from the lossless AST, so arbitrary-precision IDs, trailing zeros (1.00), and -0 display exactly as written.
  - question: Is any value rendered as HTML or executed in the tree?
    answer: Never. Every key and string value renders strictly as inert DOM text.
relatedGuideIds:
  - fix-invalid-json
  - json-minification
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## How to view a JSON file step by step

1. Click **Upload** (or drop a `.json` file into **Input JSON**) so the file is decoded in browser memory and not uploaded to our servers.
2. Click **View JSON Tree** to inspect the root object or array. Only the root expands initially so large payloads stay responsive.
3. Click branch rows or use `ArrowRight` / `ArrowLeft` / `ArrowUp` / `ArrowDown` keyboard shortcuts to walk nodes, or type a key name in **Filter JSON tree** to jump straight to nested matches.

## Common errors and troubleshooting

- **A key seems to be missing:** Only the root is open at first, and long lists show 500 rows at a time. Type part of the key in **Filter JSON tree**, or use **Expand level** and **Load 500 more**.
- **Copied objects have no line breaks:** **Copy value** gives the whole object or array as compact JSON. Paste it into [JSON Formatter](/json-formatter) to indent it.
- **Two rows have the same path:** The object contains the same key twice, and both rows are marked as duplicates. A JSONPath cannot point to just one of them.
- **A log file is refused (`JSON_TRAILING_CONTENT`):** Files with one JSON value per line are not a single document. View one line at a time, or wrap the lines in an array.

## Limits and resource protection

- **Local Web Worker parsing:** Inputs larger than `128 KiB` parse in a local Web Worker with **Cancel** and a `30 s` timeout.
- **Bounded DOM rendering:** Tree rendering caps visible rows at `500` per incremental batch (`Load 500 more` when expanded further), caps total nodes at `500,000` (`INPUT_TOO_COMPLEX`), nesting depth at `2,500` levels (`INPUT_TOO_DEEP`), and input size at `10 MiB` (`INPUT_TOO_LARGE`).
- **Session reset:** Click **Reset session** to clear the editor, parsed tree, search filter, and session history.
