---
headings:
  definition: 'What the 128 characters are'
  steps: 'Search the table'
  examples: 'Two searches'
  options: 'The search field'
showExampleSizes: false
definition: |-
  ASCII gives a number to 128 characters: the English letters, digits, punctuation and a set of control codes. Its numbers live on in UTF-8, so they matter whenever bytes are read by hand.
steps:
  - 'Type a character, a number, an escape or part of a name.'
  - 'Read the row: decimal, hex, octal and binary.'
  - 'Copy the character, or the escape for a control code.'
examples:
  - title: 'Looking for the tab'
    input: 'tab'
    note: 'Horizontal and vertical tab both fit.'
  - title: 'A code from a hex dump'
    input: '0x41'
    note: 'With 0x in front the number is read as hex.'
options:
  - name: 'Find'
    description: 'Accepts a sign, a decimal or hex code, an escape such as \n, or words from the name.'
errorReference:
  - code: ASCII_NOTHING_FOUND
    description: 'No row fits the search. Characters beyond 127 are not ASCII.'
faq:
  - question: 'Where is é or €?'
    answer: 'Not in ASCII. They have Unicode numbers, and UTF-8 stores them in two or three bytes.'
  - question: 'What are the control characters for?'
    answer: 'They steer a device or mark structure. Line feed, carriage return and tab are the ones still in daily use.'
  - question: 'Why do line endings differ?'
    answer: 'Windows ends a line with carriage return and line feed, Linux and macOS with line feed alone.'
relatedGuideIds: [garbled-characters]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Patterns in the numbers

A capital letter and its small letter differ by 32, which is a single bit. The digit 0 is at 48, so the value of a digit is its code minus 48.

## The ranges at a glance

| Decimal | Hex | What is there |
| --- | --- | --- |
| `0` to `31` | `00` to `1F` | Control codes |
| `32` | `20` | Space |
| `48` to `57` | `30` to `39` | Digits `0` to `9` |
| `65` to `90` | `41` to `5A` | Capital letters `A` to `Z` |
| `97` to `122` | `61` to `7A` | Small letters `a` to `z` |
| `127` | `7F` | Delete |

The gaps between these ranges hold punctuation and signs.

## Control codes you still meet

| Code | Name | Written as | Where it shows up |
| --- | --- | --- | --- |
| `0` | Null | `\0` | Ends a string in C |
| `9` | Horizontal tab | `\t` | Columns and indentation |
| `10` | Line feed | `\n` | Ends a line |
| `13` | Carriage return | `\r` | Comes before line feed on Windows |
| `27` | Escape | | Starts terminal color codes |

## Code troubleshooting

**An invisible character breaks a file.** Find its code with the [Invisible Character Detector](/invisible-character-detector), then look it up here.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The table is part of the page. What you search for stays in your browser.
