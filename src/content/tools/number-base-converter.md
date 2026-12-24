---
headings:
  definition: What does a number base change?
  steps: How to convert a number
  examples: Hex, fractions and negative numbers
  options: Reading and showing the number
showExampleSizes: false
definition: |-
  Only the way a number is written. The base says how many digits there are before a new place starts, so 255 in decimal, FF in hex and 11111111 in binary are the same amount.

  Enter the number once and read it in all the common bases, plus one more that you choose from 3 to 36.
steps:
  - Type or paste a number.
  - Check the line above the results. It says which base the number was read in.
  - Set Input base yourself if Auto chose the wrong one.
  - Copy the row you need, or all of them.
examples:
  - title: A hex value from source code
    input: '0x1F4'
    note: 'The prefix 0x tells Auto that the digits are hex.'
  - title: A decimal fraction
    input: '0.625'
    note: 'This one ends in binary, because 0.625 is 1/2 + 1/8.'
  - title: A negative number in 8 bits
    input: 'value=-42 bits=8'
    shown: '-42, shown in 8 bits'
    note: 'The first rows put a minus sign in front. The 8-bit rows show what a signed byte in memory contains.'
options:
  - name: Input base
    description: Auto reads 0x as hex, 0b as binary and 0o as octal. Without a prefix, a number that contains A to F is hex and anything else is decimal.
  - name: Also show
    description: Adds one more base from 3 to 36. The digits after 9 are the letters A to Z.
  - name: Fixed width
    description: Adds rows for 8, 16, 32, 64 or 128 bits, with leading zeros and negative numbers in two's complement.
  - name: Digit groups
    description: Puts a space after every 4 digits in binary and hex, and after every 3 in other bases.
errorReference:
  - code: BASE_EMPTY_INPUT
    description: 'There is no number to convert.'
  - code: BASE_INVALID_DIGIT
    description: 'A character is not a digit in the base that was used. The message gives its position.'
  - code: BASE_INVALID_NUMBER
    description: 'A sign, point or comma is in the wrong place, or there are no digits.'
  - code: BASE_UNSUPPORTED
    description: 'The base is not between 2 and 36.'
  - code: INPUT_TOO_LARGE
    description: 'The number is longer than 4,096 characters.'
faq:
  - question: How do I convert hex to decimal by hand?
    answer: 'Multiply each digit by its place value and add the results. The places are 1, 16, 256 and so on from the right, so 1F4 is 1 × 256 + 15 × 16 + 4 × 1 = 500.'
  - question: Why does hex to decimal give a different last digit in JavaScript?
    answer: 'An ordinary JavaScript number is exact only up to 9007199254740991. Larger values are rounded, while this page calculates with whole numbers of any length.'
  - question: Why is 0.1 endless in binary?
    answer: 'A fraction ends in binary only when its denominator is a power of two, and 1/10 is not. The result is cut after 64 digits, and … marks the cut.'
  - question: What is two's complement?
    answer: 'It is how most computers store negative whole numbers. In 8 bits, -1 is stored as 256 - 1, which is 11111111. The same bits read as an unsigned number are 255.'
  - question: Is base 32 or 36 here the same as Base32 encoding?
    answer: 'No. This page writes one number with the digits 0 to 9 and then letters. Base32 encoding turns bytes into text and uses a different alphabet.'
relatedGuideIds:
  - large-numbers-in-json
  - cidr-subnet-sizes
  - chmod-644-755
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
---

## Large numbers keep every digit

A 64-bit ID such as `0xFFFFFFFFFFFFFFFF` is `18446744073709551615`. JavaScript's `parseInt` turns the same text into `18446744073709552000`. Here, whole numbers are never rounded. The downloaded JSON file stores them as text for the same reason.

## Spaces, commas and signs

Spaces and underscores between digits are ignored, so `DEAD BEEF` and `1_000_000` work as they are. Commas are accepted in decimal numbers when they separate thousands, as in `1,234,567`. The decimal mark is a point.

## Number conversion troubleshooting

**`1010` came out as one thousand and ten.** Nothing marks it as binary. Choose **Binary (2)** or type `0b1010`.

**A file mode such as `0755` is wrong.** A leading zero does not mean octal here. Choose **Octal (8)** or type `0o755`, which is `493`.

**`1e5` was read as hex.** The letter E is a hex digit, and scientific notation is not supported. Type `100000`.

**`FF` should be -1, not 255.** Set **Fixed width** to 8 bits and read the signed row.

**The fixed-width rows are missing.** The number has a fraction, or it needs more bits than you chose. The line above the results says which.

**The hex digits stand for letters.** To read `48 69` as a word, use [Hex to Text](/hex-to-text). For ones and zeros, use the [Binary Translator](/binary-translator).

## Limits and data handling<span id="limits-and-resource-protection"></span>

A number can have up to `4,096` characters, including prefix and separators. Conversion runs in your browser as you type, and the number is not sent to our servers.
