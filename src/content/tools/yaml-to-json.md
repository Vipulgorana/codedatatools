---
headings:
  definition: How are YAML values read?
  steps: How to convert YAML to JSON
  examples: YAML and the JSON it becomes
  options: Output and multiple documents
showExampleSizes: false
definition: |-
  Converting to JSON shows what a YAML file really means: which values are numbers, which are text and what an alias stands for.

  The converter follows the YAML 1.2 core rules. There, yes and no are ordinary words, while older readers treat them as true and false.
steps:
  - Paste YAML into Input YAML, or upload a .yaml or .yml file.
  - Choose the JSON indentation and what to do with several documents.
  - Select Convert to JSON, or press Ctrl+Enter (⌘+Enter on a Mac).
  - Read the warnings, then copy or download the JSON.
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
    note: 'yes stays a string, the merge key copies retries and mode into prod, and 0xFF becomes 255.'
  - title: Multi-document YAML stream serialized as a JSON array
    input: |
      ---
      env: dev
      ---
      env: prod
    note: 'Two documents become an array with two objects.'
options:
  - name: JSON indentation
    description: 2 spaces (default), 4 spaces or Compact.
  - name: Multi-document stream
    description: Array of documents (default), or First document only with a warning.
errorReference:
  - code: YAML_NON_STRING_KEY
    description: 'Warning. Keys that are numbers, true, false, null or collections are converted to JSON string keys.'
  - code: YAML_NON_FINITE_NUMBER
    description: 'Warning. JSON has no .inf, -.inf or .nan, so the value became null.'
  - code: YAML_UNQUOTED_TEMPLATE
    description: 'Warning. An unquoted {{ … }} is read as nested inline mappings, not as text. Put quotes around the value.'
  - code: YAML_DUPLICATE_KEY
    description: 'Warning. A key repeats. The JSON has its last value.'
  - code: YAML_ALIAS_LIMIT_EXCEEDED
    description: 'Alias expansion exceeds the 100-reference / 200,000-node safety bound.'
  - code: YAML_UNSUPPORTED_TAG
    description: 'Custom or non-Core Schema YAML tags are disallowed.'
  - code: YAML_TAB_INDENT
    description: 'Tabs cannot be used for YAML block indentation.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 2 MiB.'
  - code: YAML_EMPTY_INPUT
    description: 'Input is empty or contains whitespace only.'
  - code: YAML_EXTRA_DOCUMENTS_IGNORED
    description: 'Warning. The file has several documents, and only the first was converted.'
  - code: YAML_BAD_INDENT
    description: 'Block indentation is inconsistent inside a mapping or sequence.'
  - code: YAML_UNCLOSED_STRING
    description: 'A quoted string has no closing quote.'
  - code: YAML_UNCLOSED_FLOW
    description: 'A [ ] or { } collection is not closed.'
  - code: YAML_INVALID_ESCAPE
    description: 'A double-quoted string contains an unknown backslash escape.'
  - code: YAML_CIRCULAR_ALIAS
    description: 'An alias refers to an anchor that contains it.'
  - code: YAML_UNKNOWN_ALIAS
    description: 'An alias refers to an anchor that was not defined.'
  - code: INPUT_TOO_DEEP
    description: 'The input is nested more than 250 levels deep.'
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
    description: 'The input has more than 100,000 values.'
faq:
  - question: Why did my version number or ZIP code change?
    answer: 'Unquoted 012 is the number 12. Put quotes around anything that is a label rather than a quantity.'
  - question: What happens to comments?
    answer: 'They are dropped, because JSON has nowhere to keep them.'
  - question: Are custom tags supported?
    answer: 'Do not rely on application tags such as those in CloudFormation templates. They have meaning only to the program that defines them.'
  - question: Can a file with many aliases freeze the page?
    answer: 'Expansion stops at 100 aliases and 200,000 values.'
relatedGuideIds:
  - json-vs-yaml
  - large-numbers-in-json
  - yaml-multiline-strings
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## What happens to each kind of value

| YAML | JSON |
| --- | --- |
| `~`, `null` or nothing | `null` |
| `true`, `false` | booleans |
| `yes`, `no`, `on`, `off` | strings |
| `012`, `0xFF`, `0o75` | `12`, `255`, `61` |
| `.inf`, `.nan` | `null`, with a warning |
| a number used as a key | a string key, with a warning |

To tidy the file without converting it, use the [YAML Formatter](/yaml-formatter). For the reverse, use [JSON to YAML](/json-to-yaml).

## YAML conversion troubleshooting

**A value with a second colon is refused.** Quote it, as in `note: "see: below"`.

**A key vanished.** It appeared twice. Only the last value is kept, and a warning names it.

**Indentation errors.** Use spaces, not tabs.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `2 MiB` |
| Automatic processing | Up to `256 KiB` |
| Output preview | Up to `256 KiB` |
| Nesting | `250` levels |

The YAML is read in your browser and is not sent to our servers.
