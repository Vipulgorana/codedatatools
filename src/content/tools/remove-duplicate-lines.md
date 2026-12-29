---
headings:
  definition: Which lines does it remove?
  steps: How to remove duplicate lines
  examples: Lists before and after
  options: Which copies to keep, sorting and spaces
showExampleSizes: false
definition: |-
  Every line that already appeared further up in the list. Nothing else moves unless you ask for a sorted result.

  It's made for the list you get after combining files, where the same email address, URL or product number shows up twice. You can also do the opposite and show only the entries that repeat.
steps:
  - Paste the list into Your lines, with one entry per line, or upload a text file.
  - Leave Keep on First of each line, or choose another way.
  - Decide whether case and spaces count. Choose an order under Sort if you want one.
  - Copy the clean list. The message above it says how many lines were removed.
examples:
  - title: Combined address lists
    input: |-
      mia@example.com
      tom@example.com
      ana@example.org
      tom@example.com
      mia@example.com
    note: 'Two of the five lines are repeats. The first copy of each address stays where it was.'
  - title: Almost the same
    input: |-
      Blue shirt
      blue shirt
      Blue shirt, size M
    note: 'All three lines stay, because a capital letter makes a difference. With Ignore case the second one is removed. The third has more text, so it is never a duplicate.'
options:
  - name: Keep
    description: The first copy (default), the last copy, only lines that occur once, one copy of each line that repeats, or all lines. Use All lines when you only want to sort or trim.
  - name: Sort
    description: Original order (default), A to Z or Z to A. Whole numbers are compared by value, so item 2 comes before item 10. Minus signs and decimals are not, so 1.5 comes before 1.10. Empty lines are left out of a sorted list.
  - name: Ignore case
    description: Off by default. Treats Blue and blue as the same line. The copy that stays keeps its own spelling.
  - name: Trim spaces
    description: Off by default. Removes spaces and tabs at the start and end of each line before lines are compared.
  - name: Remove empty lines
    description: Off by default. Empty lines are otherwise kept, because they often separate groups.
errorReference:
  - code: LINES_EMPTY_INPUT
    description: 'The input has no line with text.'
  - code: LINES_REMOVED
    description: 'Note. Says how many lines were removed and how many are left. The link goes to the first one.'
  - code: LINES_SPACES_DIFFER
    description: 'Note. Two lines look the same, but one has extra spaces at an end. Trim spaces makes them equal.'
  - code: LINES_NONE_LEFT
    description: 'Note. No line fits the choice under Keep, for example no line repeats.'
  - code: INPUT_TOO_LARGE
    description: 'The text is larger than 10 MiB.'
faq:
  - question: How do I find which lines are duplicated?
    answer: 'Set Keep to Lines that repeat. The result has one copy of each line that occurs more than once.'
  - question: Can it compare only one column of a CSV file?
    answer: 'No. Whole lines are compared, so rows that differ in any column are different. Use the remove duplicates command of a spreadsheet for that.'
  - question: How do I do this on the command line?
    answer: "awk '!seen[$0]++' file.txt keeps the first copy of each line in the original order. sort -u file.txt sorts as well."
  - question: Which copy should I keep, the first or the last?
    answer: 'The first is right for most lists. The last is useful when later lines are newer, such as settings where the last value wins.'
relatedGuideIds: [invisible-characters]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## What counts as the same line

Two lines are the same only when every character matches. These differences are easy to miss:

| Difference | What to do |
| --- | --- |
| Spaces or tabs at the start or end | Turn on Trim spaces |
| Uppercase and lowercase | Turn on Ignore case |
| A comma after all entries but the last | Remove the commas first |
| `http://` and `https://`, or a slash at the end of a URL | Correct them before you compare |

To see what changed between two versions of a list, use [Text Diff](/text-diff). To count entries or words, use the [Word Counter](/word-counter).

## Compare two lists

Removing repeats cleans one list. To see which lines two or three lists share, paste each one into the [Venn Diagram Maker](/venn-diagram-maker).

## Duplicate line troubleshooting

**Nothing was removed.** Look for the note about spaces. Text copied from a web page or a spreadsheet often has spaces that you cannot see.

**A sorted list has lost its empty lines.** They can't be placed in alphabetical order. If they separate groups, sort each group on its own.

**The order of names with accents looks odd.** Letters such as é are sorted next to e. Some languages place them elsewhere, but this page doesn't follow their rules.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | `512 KiB` |

The kind of line break stays the same. If a text mixes several kinds, the first one is used for all lines.

Your list is not saved or sent to our servers.
