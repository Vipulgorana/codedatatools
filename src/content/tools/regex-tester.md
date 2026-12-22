---
definition: Test JavaScript (ECMAScript) regular expressions against local text inside an isolated Web Worker. Inspect numbered capture groups, named capture groups, UTF-16 match indices, and live replacement previews with a hard worker timeout to contain catastrophic backtracking (ReDoS).
steps:
  - Enter a JavaScript regular expression pattern and toggle flags (g, i, m, s, u, v, y).
  - Optionally enable Replace preview and supply a replacement template using $&, $1, $<name>, or $$.
  - Paste text or upload a file in the Test text editor, then click Test Regex (or press Ctrl+Enter).
  - Inspect the matches table and capture groups, copy matched substrings, or download the structured JSON report.
examples:
  - title: Named & numbered capture groups with replacement preview
    input: '{"pattern":"(?<year>\\d{4})-(\\d{2})-(\\d{2})","flags":"g","text":"2026-12-18 and 2027-01-05","replacement":"$2/$3/$<year>"}'
    note: Captures both named and numbered groups with [start..end] character ranges and previews JavaScript String.prototype.replace substitutions safely.
  - title: Whole-word matches with the Unicode flag
    input: '{"pattern":"\\b\\w+\\b","flags":"gu","text":"hello_world 123"}'
    note: Uses \b word boundaries to report each complete word with its [start..end] range.
options:
  - name: JavaScript Flags (g, i, m, s, u, v, y)
    description: Supports ECMAScript flags natively. Flags u (unicode) and v (unicodeSets) are mutually exclusive; ES2024 v is enabled when supported by the current browser engine.
  - name: Replace preview
    description: Runs String.prototype.replace in the same isolated Web Worker and displays escaped plain text output without executing HTML or user templates.
errorReference:
  - code: REGEX_EMPTY_PATTERN
    description: 'Enter a regular expression pattern before running a test.'
  - code: REGEX_INVALID_PATTERN
    description: 'ECMAScript RegExp syntax error reported directly from the browser runtime.'
  - code: REGEX_INVALID_FLAG
    description: 'Flag is not in the supported ECMAScript set (g, i, m, s, u, v, y).'
  - code: REGEX_FLAG_CONFLICT
    description: 'Flags u and v cannot be active at the same time.'
  - code: REGEX_MATCH_LIMIT
    description: 'Truncated display after 1,000 matches to keep browser table rendering responsive.'
  - code: REGEX_CAPTURE_LIMIT
    description: 'The captured text of all matches together exceeds 2 MiB, usually because a group repeats most of the text for every match. Later matches are left out.'
  - code: REGEX_OUTPUT_TOO_LARGE
    description: 'Replacement preview exceeded the 2 MiB output cap and was omitted.'
  - code: REGEX_UNSUPPORTED_FLAG
    description: 'The current browser does not support a selected flag, such as v in older versions.'
  - code: INPUT_TOO_LARGE
    description: 'Pattern exceeds 8,192 characters or test text exceeds 512 KiB.'
faq:
  - question: Which regular expression flavor does Regex Tester use?
    answer: 'Regex Tester uses your browser’s native ECMAScript RegExp engine. PCRE-only features such as possessive quantifiers (*+), a leading inline flag such as (?i), and Python or Go extensions are rejected as invalid syntax. Scoped modifiers such as (?i:abc) work only in browsers that support ES2025.'
  - question: How does it protect against catastrophic backtracking (ReDoS)?
    answer: 'Every pattern evaluation executes exclusively inside a dedicated Web Worker with a hard 2.5-second termination timer, never on the UI thread. If a nested quantifier pattern stalls, the tool terminates the worker and displays a timeout alert without freezing the tab.'
  - question: Are patterns or test data evaluated with eval() or sent anywhere?
    answer: 'No. Patterns are compiled solely with new RegExp(pattern, flags), and your pattern and test text are not uploaded to our servers or written to browser storage.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Debugging ECMAScript validation patterns, log parsers, and structured string extractors safely before deploying client or Node code.
- Verifying capture group indices and string replacements offline without pasting private logs into remote servers.

## Common errors and troubleshooting

- **Only one match appears:** Turn on the `g` flag. Without it, JavaScript stops after the first match.
- **Invalid pattern (`REGEX_INVALID_PATTERN`):** Enter the pattern without surrounding slashes, and set flags with the flag controls.
- **Timeout:** Look for nested quantifiers such as `(a+)+` and rewrite them so that each character can match in only one way.

## Limits and resource protection

- Runs strictly in an isolated Web Worker (`worker: 'always'`) with a `2.5 s` hard termination timeout, `512 KiB` test text cap, `8,192`-character pattern cap, `1,000` displayed match cap, `2 MiB` captured text cap, and `2 MiB` replacement preview cap.
