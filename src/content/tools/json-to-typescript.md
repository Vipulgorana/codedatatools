---
definition: Generate clean TypeScript interfaces or type aliases from sample JSON directly in your browser without executing or transmitting user data. JSON to TypeScript infers nested object interfaces, array item unions, optional keys across inconsistent records, safe quoting for invalid property identifiers, and reserved-word disambiguation.
steps:
  - Paste a representative JSON object or array into Input JSON, upload a .json file, or click Sample.
  - Pick interface (default) or type alias from Output syntax in the toolbar (or Options on smaller screens), and optionally enable Add readonly modifiers.
  - Click Generate TypeScript or press Ctrl/⌘+Enter.
  - Review any numeric precision or duplicate-key notices, then Copy or Download (<name>.types.ts or types.ts).
examples:
  - title: Infer optional properties, mixed unions and quoted keys
    input: '{"service":"auth","first-name":"Ada","empty":[],"tags":[1,"alpha",null],"users":[{"id":1,"role":"admin"},{"id":2,"active":true}]}'
    note: Keys missing from one array object become optional (?) properties; non-identifier keys such as "first-name" keep quotes cleanly, and empty arrays default to unknown[].
  - title: Disambiguate reserved names and colliding nested types
    input: '{"class":"tier-1","id":90071992547409931234,"meta":{"created":{"ok":true}},"audit":{"created":{"at":"2026-12-16"}}}'
    note: Colliding nested objects become Created and Created2 deterministically, and integers beyond ±2^53−1 raise a precision reminder.
options:
  - name: Output syntax (interface / type alias)
    description: Emits export interface blocks (default) or export type aliases. Both compile identically under strict TypeScript.
  - name: Add readonly modifiers
    description: Unchecked by default. Enable to emit readonly property modifiers and readonly array tuples/slices.
  - name: Auto-process on input
    description: Unchecked on first visit. Generates automatically after a 300 ms typing pause up to 512 KiB.
errorReference:
  - code: TS_PRECISION_LOSS_WARNING
    description: 'Info notice (TypeScript still generated). Input contains an integer exceeding JavaScript Number.MAX_SAFE_INTEGER (±2^53−1). TypeScript types all JSON numbers as `number`, so runtime JSON.parse would lose low digits unless parsed via custom string/bigint handling.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning (TypeScript still generated). Duplicate keys inside the same object merge into the property type union cleanly.'
  - code: OUTPUT_TOO_LARGE
    description: 'Generated TypeScript exceeds the 10 MiB limit.'
  - code: INPUT_TOO_COMPLEX
    description: 'JSON AST exceeds the 200,000-node inference cap.'
  - code: INPUT_TOO_DEEP
    description: 'Nesting depth exceeds the 500-level inference limit.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 5 MiB limit and was not processed.'
  - code: INPUT_INVALID_UNICODE
    description: 'Input contains a broken (unpaired) UTF-16 surrogate.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'Unexpected token or non-standard outer whitespace outside strings.'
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
  - question: Does JSON to TypeScript guarantee a complete API schema from one sample?
    answer: No. A single JSON example cannot reveal nullable fields that happen to have non-null values in the sample, or optional fields absent from the sample object. Empty arrays infer as unknown[]. Review and tighten generated types against your API specification.
  - question: How are invalid JavaScript identifiers or reserved words handled?
    answer: Object property keys with hyphens, spaces, or leading digits (like "first-name") stay double-quoted on the interface member. Interface names that would shadow a built-in type get a suffix (a nested "date" object becomes DateType), and colliding names are numbered (Item, Item2).
  - question: Why does a warning appear for large integers like 90071992547409931234?
    answer: TypeScript's type system models JSON numbers as `number` (IEEE-754 double). While the lossless AST avoids losing those digits during type generation, standard runtime JSON.parse rounds integers beyond ±2^53−1—so a TS_PRECISION_LOSS_WARNING notice reminds you to handle large IDs as strings or bigints if needed.
  - question: Is any input executed or evaluated to infer types?
    answer: Never. Output is derived purely from syntax-validated AST nodes without eval, Function, or DOM execution.
relatedGuideIds:
  - fix-invalid-json
  - json-minification
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Type inference rules and limitations

- **Sample-driven inference:** Types describe only shapes visible in the provided JSON sample. Optional markers (`?`) appear when objects inside an array omit keys present in sibling elements.
- **Deterministic naming:** Output is byte-identical on repeated runs, disambiguates colliding sub-interface names numerically (`Item`, `Item2`), and avoids TypeScript reserved keywords.

## Common errors and troubleshooting

- **A property has type `null`:** The sample only contained `null` there. Add a record with a real value: `[{"a":null},{"a":1}]` gives `null | number`.
- **A property has type `unknown[]`:** The array was empty in the sample. Add one typical item.
- **An optional property is missing its `?`:** Optional properties are found by comparing objects in the same array. Paste an array with several records, including one without that key.
- **Hundreds of similar interfaces:** Keys that are data, such as dates or IDs, each get their own interface. Keep one entry in the sample, then replace the result with a `Record<string, ...>` type by hand.
- **Large ID notice (`TS_PRECISION_LOSS_WARNING`):** The generated type is `number`, but `JSON.parse` can round that value. Have the API send the ID as a string if you control it.

## Limits and resource protection

- **Local Web Worker execution:** Inputs above `128 KiB` run in a dedicated Web Worker with **Cancel** and a `30 s` timeout.
- **Application caps:** Input stops at `5 MiB`, AST depth at `500` levels, AST nodes at `200,000`, and generated TypeScript at `10 MiB`. Outputs above `512 KiB` skip preview rendering while staying exportable.
- **Session clear:** Open **Options** → **Reset and discard undo history** to reset both editors and undo history.
