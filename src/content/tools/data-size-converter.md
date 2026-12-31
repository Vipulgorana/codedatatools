---
headings:
  definition: 'Why the same disk shows two sizes'
  steps: 'Convert a file size'
  examples: 'A disk and a disc'
  options: 'Unit and speed'
showExampleSizes: false
definition: |-
  A drive sold as 1 TB shows up as about 931 GiB on a computer. Both are right: one counts in thousands and the other in steps of 1024.

  Enter a size in any unit to see it in all the others, along with the time a download of that size takes.
steps:
  - 'Enter the number and pick its unit, or type both, such as 4.7 GB.'
  - 'Set the speed of your connection.'
  - 'Read the row you need and copy it.'
examples:
  - title: 'A new external drive'
    input: '1 TB'
    note: 'Windows divides by 1024 three times and calls the result GB, so it shows 931.'
  - title: 'A single layer DVD'
    input: '4.7 GB'
    note: 'The capacity on the box is counted in thousands.'
options:
  - name: 'Unit'
    description: 'The unit of the number you typed. A unit written after the number wins.'
  - name: 'Connection speed'
    description: 'In megabits per second, as internet providers state it. Eight bits make one byte.'
errorReference:
  - code: SIZE_EMPTY_INPUT
    description: 'There is no number.'
  - code: SIZE_INVALID_VALUE
    description: 'The text is not a size.'
  - code: SIZE_UNKNOWN_UNIT
    description: 'The unit is not one of the list.'
faq:
  - question: 'Is MB the same as Mb?'
    answer: 'On this page a size such as 100 mb means megabytes. Megabits are written Mbit.'
  - question: 'Why does my download take longer than shown?'
    answer: 'The time assumes the full speed all the way. Wi-Fi, the server and other devices take their share.'
  - question: 'Which unit should I use in a program?'
    answer: 'Say what you mean: kB and MB for thousands, KiB and MiB for 1024.'
relatedGuideIds: [upload-size-limits]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Thousands and 1024s

| Name | Bytes |
| --- | --- |
| kB | 1,000 |
| KiB | 1,024 |
| MB | 1,000,000 |
| MiB | 1,048,576 |

## Size troubleshooting

**The number with a comma is read wrongly.** Commas are thousands separators. Write decimals with a point.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The arithmetic runs in your browser with whole numbers, so large sizes keep all their digits.
