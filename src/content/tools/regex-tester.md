---
headings:
  definition: What can you test here?
  steps: How to test a regular expression
  examples: Patterns with their matches
  options: Flags and replacement preview
showExampleSizes: false
definition: |-
  Regex Tester runs your pattern with the same engine that JavaScript uses in your browser. Each match is marked in your text and listed with its position and what every capture group caught, and you can preview a replacement.

  Other languages have their own dialects, so test those patterns in their own tools.
steps:
  - Type the pattern without slashes, and set the flags.
  - Paste or upload the text to search.
  - Turn on Replace preview if you want to try a replacement.
  - Select Test Regex, or press Ctrl+Enter (⌘+Enter on a Mac). Select a range in the list to jump to that match.
examples:
  - title: Named & numbered capture groups with replacement preview
    input: '{"pattern":"(?<year>\\d{4})-(\\d{2})-(\\d{2})","flags":"g","text":"2026-12-18 and 2027-01-05","replacement":"$2/$3/$<year>"}'
    note: 'A named group and numbered groups on two dates. The replacement rearranges each one.'
  - title: Whole-word matches with the Unicode flag
    input: '{"pattern":"\\b\\w+\\b","flags":"gu","text":"hello_world 123"}'
    note: 'The g flag finds every word, not only the first.'
options:
  - name: Flags
    description: g, i, m, s, u, v and y, as in JavaScript. u and v cannot be combined.
  - name: Replace preview
    description: Shows what String.replace would return, with $1, $<name>, $& and $$.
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
    description: 'The replaced text is larger than 2 MiB, so it is not shown.'
  - code: REGEX_UNSUPPORTED_FLAG
    description: 'The current browser does not support a selected flag, such as v in older versions.'
  - code: INPUT_TOO_LARGE
    description: 'Pattern exceeds 8,192 characters or test text exceeds 512 KiB.'
faq:
  - question: Will my pattern work in Python, Go or PCRE?
    answer: 'Not necessarily. Possessive quantifiers and a leading (?i) are rejected here, and other features behave differently between languages.'
  - question: Why did my test time out?
    answer: 'Some patterns, such as (a+)+b, try a huge number of paths on text that almost matches. The test is stopped after 2.5 seconds. The same pattern can stall a server.'
  - question: Why are positions different from what I count?
    answer: 'They are JavaScript string indexes. An emoji takes two of them.'
  - question: Is a passing pattern safe for validating input?
    answer: 'It shows how the pattern behaves on your samples. Also test input that should be rejected, and anchor the pattern with ^ and $ when the whole value must match.'
relatedGuideIds: [invisible-characters, regex-different-languages]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Testing a validation pattern

Put several values on separate lines, add the flags `g` and `m`, and anchor with `^` and `$`. A line that does not appear in the matches is one your rule rejects.

## If you do not know the syntax by heart

Open Syntax reference above the text. It lists the parts that patterns need most often, and a press puts one into your pattern at the cursor.

## Regex troubleshooting

**Only the first match appears.** Turn on `g`.

**"Invalid regular expression".** Remove the surrounding slashes and check for an unclosed group or bracket.

**A dot does not cross lines.** Turn on the `s` flag.

**`^` matches only at the very start.** Turn on `m` to make it match at each line.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `512 KiB` |
| Pattern length | `8,192` characters |
| Matches shown | `1,000` |
| Running time | `2.5 s` |

The pattern runs in a background thread of your browser. Neither the pattern nor the text is uploaded to our servers.
