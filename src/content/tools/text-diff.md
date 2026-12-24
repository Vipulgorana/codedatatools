---
headings:
  definition: What does a text comparison show?
  steps: How to compare two texts
  examples: Comparisons by line and by word
  options: Comparison options
showExampleSizes: false
definition: |-
  Text Diff puts an original and a changed version side by side, line by line, and marks the words that differ. It helps when you have two copies of a config file, a paragraph or a log and no version control to tell you what moved.

  On a narrow screen the two sides are shown in one column, with the old line above the new one.
steps:
  - Paste or upload the first version into Original text and the second into Modified text.
  - Choose Line, Word or Character.
  - Select Compare Text, or press Ctrl+Enter (⌘+Enter on a Mac).
  - Step through the changes with the arrow buttons, or turn off a kind of change to ignore it.
  - Copy or download the result. Edit brings the two editors back.
examples:
  - title: Line-level comparison of configuration notes
    input: |
      {"left":"version: 1.0.0\nmode: local\n","right":"version: 1.2.0\nmode: local\ndiff: enabled\n"}
    note: 'A changed version number is shown as one removed and one added line, and the new line at the end as an addition.'
  - title: Word-level prose comparison
    input: |
      {"left":"The quick brown fox jumps.","right":"The fast brown fox leaps.","granularity":"word"}
    note: 'Word mode points at quick and jumps, not at the whole sentence.'
options:
  - name: Granularity
    description: Line for files and code, Word for prose, Character for a short value such as a key.
  - name: Ignore whitespace and Ignore case
    description: Treats lines that differ only in spacing or capitals as equal. The text shown is still your own.
  - name: Auto-compare
    description: Off on first visit. When it is on, the texts are compared again shortly after you stop typing, and the editors stay above the result. Above 256 KiB for both texts together it waits for the Compare Text button.
errorReference:
  - code: INPUT_TOO_LARGE
    description: 'The two texts together are larger than 2 MiB, so they were not compared.'
  - code: DIFF_INPUT_TOO_LARGE_FOR_GRANULARITY
    description: 'Token count exceeds the limit for the chosen granularity (25,000 lines/words or 12,000 graphemes per side).'
  - code: DIFF_EDIT_LIMIT_EXCEEDED
    description: 'Sequence differences exceed the 4,000-edit-step bound; compare smaller excerpts.'
  - code: DIFF_OUTPUT_TRUNCATED
    description: 'Warning. The diff has more than 30,000 entries, so it was cut off.'
faq:
  - question: When is a line shown as changed, and when as removed and added?
    answer: 'Two lines at the same place count as one changed line when they share enough words, or when as many lines were removed there as were added. Otherwise the old line is shown as removed and the new one as added.'
  - question: Why is there an empty added line at the end?
    answer: 'One of the texts ends with a line break and the other does not.'
  - question: Why is a moved paragraph shown as removed and added?
    answer: 'The comparison keeps the order of the text. A block that moved has no partner in its new place.'
  - question: Should I use this for JSON?
    answer: 'Use JSON Diff. It ignores key order and formatting, which a text comparison reports as changes.'
  - question: Can I apply the downloaded file with git or patch?
    answer: 'Check it first. It is meant for reading and sharing, and it has not been tested here as input for patching tools.'
  - question: Is HTML in my text executed?
    answer: 'No. All of it is shown as characters.'
relatedGuideIds: [invisible-characters, line-endings-crlf-lf]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Getting a useful result

Put the older version on the left, so that removed and added mean what you expect. If two files were saved on different systems and each line seems different, check the indentation and try **Ignore whitespace**.

To compare data by structure, use [JSON Diff](/json-diff). Format minified code first, for example with the [CSS Formatter](/css-formatter) or the [SQL Formatter](/sql-formatter), or the whole file is one long line.

## Comparison troubleshooting

**"Too many differences".** The two texts have little in common. Compare smaller parts, or switch to Line.

**Character mode is refused.** It is limited to shorter texts. Use Word.

**Auto-compare does nothing.** The two texts are above `256 KiB` together. Select **Compare Text** instead.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `2 MiB` |
| Automatic processing | Up to `256 KiB` |
| Lines or words per side | `25,000` |
| Characters per side in Character mode | `12,000` |
| Differences | `4,000` edit steps |

The input limit applies to the two texts together. They are compared in your browser and are not sent to our servers.
