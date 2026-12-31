---
headings:
  definition: "A calculator for whole numbers"
  steps: "Calculate in any base"
  examples: "Calculations to try"
  options: "Settings"
showExampleSizes: false
definition: "This calculator works with whole numbers written in hexadecimal, decimal, octal or binary, and shows each result in all four.\n\nYou can mix bases in one line with the prefixes 0x, 0b and 0o."
steps:
  - "Type a calculation, such as 0xFF + 1."
  - "Set the base for numbers that have no prefix."
  - "Copy the result in the base you need."
examples:
  - title: "Add in two bases"
    input: "0xFF + 0b101"
    note: "A prefix sets the base of each number."
  - title: "Mask the low byte"
    input: "0x1234 & 0xFF"
    note: "AND keeps the bits that both numbers have."
  - title: "Shift left"
    input: "1 << 10"
    note: "Each place doubles the number."
options:
  - name: "Numbers without a prefix"
    description: "Read as decimal unless you choose another base. In base 16 only 0x counts as a prefix."
errorReference:
  - code: CALC_EMPTY_INPUT
    description: "There is nothing to calculate."
  - code: CALC_SYNTAX
    description: "A number, operator or parenthesis is missing or wrong."
  - code: CALC_DIVIDE_BY_ZERO
    description: "A division or remainder by zero."
  - code: CALC_TOO_LARGE
    description: "A number or shift is larger than 1,024 bits."
faq:
  - question: "How are negative numbers shown?"
    answer: "With a minus sign. There is no fixed width, so no two’s complement form."
  - question: "What does division do with a remainder?"
    answer: "It drops it. Use % to get the remainder."
  - question: "Can I use spaces or underscores in a long number?"
    answer: "Underscores are ignored, so 1111_0000 works. A space ends the number."
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Operators

| Type | It does | Result in decimal |
| --- | --- | --- |
| `(0x10 + 2) * 3` | Parentheses first | 54 |
| `7 / 2` | Divides and drops the remainder | 3 |
| `17 % 5` | Remainder | 2 |
| `0xF0 \| 0x0F` | OR: bits in either number | 255 |
| `0xFF ^ 0x0F` | XOR: bits that differ | 240 |
| `0x100 >> 4` | Shift right | 16 |
| `~0` | NOT: flips every bit | -1 |

## Where hex turns up

Color values such as `#FF8800`, memory addresses, file signatures and permission masks are written in hex, because one hex digit stands for exactly four bits.

## Calculation troubleshooting

**Order of operations.** Parentheses first, then multiply, divide and remainder, then add and subtract, then shifts, then AND, XOR and OR.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The calculation runs in your browser with exact integers.
