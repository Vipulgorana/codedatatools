---
definition: Format, indent, and validate YAML 1.2 Core Schema documents locally in your browser. Preserves comments (#), anchors (&name), aliases (*name), and multi-document stream markers (--- / ...) while rejecting tabs in block indentation, custom unsafe tags, and exponential alias-expansion bombs cleanly with exact line and column diagnostics.
steps:
  - Paste YAML into Input YAML, upload a .yaml or .yml file, or click Sample.
  - 'Choose 2 spaces (default) or 4 spaces indentation, and toggle Preserve # comments in Options.'
  - Click Format YAML or press Ctrl/⌘+Enter (or enable Auto-process up to 256 KiB).
  - Review any duplicate-key warnings, then copy or download formatted.yaml.
examples:
  - title: Multi-document YAML 1.2 configuration with comments, anchors, and flow items
    input: |
      # Service configuration
      defaults: &def
        timeout: 30
        confirm_label: yes # kept as plain string under YAML 1.2 Core
      service:
        settings: *def
        ports: [8080, 8443]
      ---
      environment: staging
    note: Normalizes block indentation while keeping comments, anchors/aliases, and YAML 1.2 plain strings intact.
  - title: Multiline literal block scalar and quoted ambiguous strings
    input: |
      version: '01'
      run: |
        echo "build"
        echo "done"
    note: Preserves explicit single quotes around numeric-looking strings and literal block indentation.
options:
  - name: Indent (2 spaces / 4 spaces)
    description: Sets indentation width per nesting level across sequences and mappings. Defaults to 2 spaces.
  - name: 'Preserve # comments (default on)'
    description: Keeps block header comments and inline end-of-line comments when enabled; disable to emit comment-free normalized YAML.
errorReference:
  - code: YAML_EMPTY_INPUT
    description: 'Input is empty or contains whitespace only.'
  - code: YAML_TAB_INDENT
    description: 'Tabs are not allowed in YAML block indentation; replace leading tabs with spaces.'
  - code: YAML_BAD_INDENT
    description: 'Inconsistent block indentation inside a mapping or sequence.'
  - code: YAML_UNCLOSED_STRING
    description: 'Unterminated single-quoted or double-quoted YAML string.'
  - code: YAML_UNCLOSED_FLOW
    description: 'Unclosed [ ] or { } flow collection.'
  - code: YAML_INVALID_ESCAPE
    description: 'Invalid backslash escape sequence inside a double-quoted string.'
  - code: YAML_UNSUPPORTED_TAG
    description: 'Custom or non-Core Schema YAML tags (such as !!js/ or !!python/) are rejected for safety.'
  - code: YAML_ALIAS_LIMIT_EXCEEDED
    description: 'Alias expansions exceed the 100-reference / 200,000-node safety bound (alias bomb protection).'
  - code: YAML_CIRCULAR_ALIAS
    description: 'Anchor and alias form a cyclic reference loop.'
  - code: YAML_UNKNOWN_ALIAS
    description: 'Alias *name references an anchor not previously defined in the document.'
  - code: YAML_DUPLICATE_KEY
    description: 'Warning: repeated mapping key detected at this line.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 2 MiB YAML Formatter limit.'
  - code: INPUT_TOO_DEEP
    description: 'Nesting exceeds 250 levels.'
  - code: YAML_SYNTAX_ERROR
    description: 'Structure is not valid YAML, for example a second ": " inside an unquoted value or text after a closing quote.'
  - code: YAML_INVALID_ANCHOR
    description: 'An & marker is not followed by a valid anchor name.'
  - code: YAML_INVALID_ALIAS
    description: 'An * marker is not followed by a valid alias name.'
  - code: YAML_INVALID_TAG
    description: 'A ! tag is malformed.'
  - code: YAML_EOF
    description: 'The document ended where a value was expected.'
  - code: INPUT_TOO_COMPLEX
    description: 'Document exceeds 100,000 parsed nodes.'
faq:
  - question: How does YAML Formatter handle YAML 1.1 booleans like yes, no, on, and off?
    answer: 'YAML Formatter follows YAML 1.2 Core Schema exclusively. Only true/True/TRUE and false/False/FALSE are booleans; unquoted yes, no, on, and off remain strings.'
  - question: Does YAML Formatter protect against "billion laughs" alias expansion bombs?
    answer: 'Yes. Both YAML Formatter and YAML to JSON validate anchor graphs upfront against a strict 100-alias-expansion and 200,000-expanded-node safety limit, rejecting exponential payloads before expansion.'
  - question: Are custom tags like !!python/object or !!js/function allowed?
    answer: 'No. Only standard YAML 1.2 Core Schema tags (!!null, !!bool, !!int, !!float, !!str, !!seq, !!map) are accepted.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Normalizing multi-file Kubernetes, GitHub Actions, or OpenAPI YAML fragments offline before code review.
- Detecting accidental tab characters or misaligned block indentation with exact line/column jumps.

## Common errors and troubleshooting

- **Tab in indentation (`YAML_TAB_INDENT`):** Replace leading tabs with spaces.
- **Unexpected indentation (`YAML_BAD_INDENT`):** Keys in the same mapping must start in the same column.
- **Second colon in a value (`YAML_SYNTAX_ERROR`):** Quote the value, for example `title: "Part 1: Setup"`.

## Limits and resource protection

- Runs locally in browser memory (Web Worker above `64 KiB`, `30 s` timeout, `2 MiB` input limit, `250`-level nesting cap, `100,000` CST node limit, `100` alias-expansion cap).
