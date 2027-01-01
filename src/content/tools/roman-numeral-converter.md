---
headings:
  definition: 'Reading numbers on clocks and title pages'
  steps: 'Convert a Roman numeral'
  examples: 'Numbers and numerals'
  options: 'The one field'
showExampleSizes: false
definition: |-
  Roman numerals turn up on clock faces, film credits, building stones and in book chapters. Enter a number or a numeral and get the other one.

  The result also shows how it is put together, which helps when you want to learn the system instead of only looking it up.
steps:
  - 'Type a number from 1 to 3999, or letters such as XIV.'
  - 'Read the result and its parts.'
  - 'Copy the value you need.'
examples:
  - title: 'A year on a film'
    input: '1994'
    note: 'M is 1000, CM is 900, XC is 90 and IV is 4.'
  - title: 'Four on a clock face'
    input: 'IIII'
    note: 'Many clocks write IIII. It is read as 4 and the usual spelling IV is pointed out.'
options:
  - name: 'Number and Roman numeral'
    description: 'One field for both. Small letters are accepted.'
errorReference:
  - code: ROMAN_EMPTY_INPUT
    description: 'The field is empty.'
  - code: ROMAN_OUT_OF_RANGE
    description: 'The number is below 1 or above 3999.'
  - code: ROMAN_NOT_A_NUMBER
    description: 'The text holds other characters than digits or the seven letters.'
  - code: ROMAN_NOT_STANDARD
    description: 'Warning. The numeral can be read but is not written the usual way.'
faq:
  - question: 'Why does it stop at 3999?'
    answer: '4000 would need a line above the letter or four Ms. Neither is part of the everyday system.'
  - question: 'Is there a zero?'
    answer: 'No. The Romans wrote no sign for it.'
  - question: 'Why is 1999 not written IM?'
    answer: 'Only I, X and C are put before a larger letter, and only before the next two sizes. So 999 is CMXCIX.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## The seven letters

| Letter | Value |
| --- | --- |
| I | 1 |
| V | 5 |
| X | 10 |
| L | 50 |
| C | 100 |
| D | 500 |
| M | 1000 |

## Numeral troubleshooting

**The result differs from the stone.** Older inscriptions often add instead of subtracting, as in XXXX for 40. The value is the same.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The conversion runs in your browser and nothing is sent to our servers.
