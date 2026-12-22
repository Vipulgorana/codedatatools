---
definition: Convert YAML 1.2 Core Schema documents to strict RFC 8259 JSON locally in your browser. Resolves standard Core scalars (null, true/false, decimal/hex/octal integers, floats), bounded anchors/aliases, merge keys (<<), and multi-document streams while treating YAML 1.1 keywords (yes, no, on, off) as strings and explicitly warning when non-string keys are stringified.
steps:
  - Paste YAML into Input YAML, upload a .yaml/.yml file, or click Sample.
  - Choose JSON Indent (2 spaces, 4 spaces, or Compact) and Multi-document stream handling (Array of documents or First document only).
  - Click Convert to JSON or press Ctrl/⌘+Enter.
  - Check any non-string-key, non-finite-number, or duplicate-key warnings, then copy or download converted.json.
examples:
  - title: YAML 1.2 Core booleans, octal/hex ints, aliases, and YAML 1.1 yes/no string preservation
    input: |
      defaults: &base
        retries: 3
        mode: yes
      prod:
        <<: *base
        flags: [true, false, null]
        hexMask: 0xFF
    note: Treats "yes" strictly as a string under YAML 1.2 Core Schema, resolves the << anchor merge cleanly, and emits hex integers in decimal JSON form.
  - title: Multi-document YAML stream serialized as a JSON array
    input: |
      ---
      env: dev
      ---
      env: prod
    note: Outputs multiple YAML documents wrapped inside a JSON array by default.
options:
  - name: JSON Indent (2 spaces / 4 spaces / Compact)
    description: Formats converted JSON output with 2 spaces (default), 4 spaces, or single-line minified output.
  - name: Multi-document stream (Array / First document only)
    description: Wraps multiple `---` separated documents into a JSON array by default, or emits only the first document with a warning.
errorReference:
  - code: YAML_NON_STRING_KEY
    description: 'Warning: numeric, boolean, null, or collection keys in YAML mappings are converted to JSON string keys.'
  - code: YAML_NON_FINITE_NUMBER
    description: 'Warning: YAML .inf, -.inf, or .nan values are serialized as JSON null because RFC 8259 forbids non-finite numbers.'
  - code: YAML_DUPLICATE_KEY
    description: 'Warning: repeated mapping key detected (last value wins in JSON output).'
  - code: YAML_ALIAS_LIMIT_EXCEEDED
    description: 'Alias expansion exceeds the 100-reference / 200,000-node safety bound.'
  - code: YAML_UNSUPPORTED_TAG
    description: 'Custom or non-Core Schema YAML tags are disallowed.'
  - code: YAML_TAB_INDENT
    description: 'Tabs cannot be used for YAML block indentation.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 2 MiB YAML to JSON limit.'
faq:
  - question: How do YAML types map to JSON types?
    answer: 'YAML ~ and null become JSON null; true/false become booleans; decimal/0x/0o integers and finite floats become JSON numbers (with .inf/-.inf/.nan mapped to JSON null plus a warning); YAML 1.1 words yes/no/on/off stay strings; sequences become JSON arrays; mappings become JSON objects with non-string keys stringified and flagged.'
  - question: What happens if a YAML mapping uses __proto__ or constructor as a key?
    answer: 'YAML to JSON serializes keys without mutating JavaScript object prototypes, so __proto__ becomes a safe literal JSON property cleanly.'
  - question: Can aliases cause browser crashes on malicious inputs?
    answer: 'No. Anchor resolution enforces a strict 100-alias-expansion limit, cycle detection, and 200,000-node ceiling.'
relatedGuideIds: []
review:
  status: draft
---

## Type mapping (YAML 1.2 Core Schema → JSON)

| YAML input | JSON output | Notes |
|---|---|---|
| `~`, `null`, empty value | `null` | Canonical null |
| `true` / `false` | `true` / `false` | YAML 1.2 Core booleans only |
| `yes`, `no`, `on`, `off` | `"yes"`, `"no"`, `"on"`, `"off"` | Preserved as strings per Core Schema |
| `42`, `0xFF`, `0o75` | `42`, `255`, `61` | Decimal JSON numbers |
| `.inf`, `-.inf`, `.nan` | `null` + warning | RFC 8259 JSON forbids non-finite numbers |
| `123: value` (non-string key) | `{"123": "value"}` + warning | Keys converted to JSON strings |

## Limits and resource protection

- Runs locally in browser memory (Web Worker above `64 KiB`, `30 s` timeout, `2 MiB` input limit, `250`-level nesting limit, `100` alias-expansion cap).
