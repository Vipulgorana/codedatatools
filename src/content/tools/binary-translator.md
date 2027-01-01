---
headings:
  definition: How does text turn into zeros and ones?
  steps: How to translate binary code
  examples: One word in each direction
  options: Direction, spacing and bad bytes
definition: |-
  Each character has a number, and binary is that number written with only 0 and 1. The letter A is 65, or 01000001.

  Paste text or binary and the page works out which way to translate. It uses UTF-8, the encoding of nearly all web pages, so accents, other scripts and emoji work too.
steps:
  - Type or paste text or binary into Text or binary, or click Sample.
  - Keep Direction on Detect, or choose Binary to text or Text to binary.
  - Read the translation, which follows your typing. For very long input, select Translate.
  - Copy or download the translation.
examples:
  - title: Binary code to text
    input: '01001000 01100101 01101100 01101100 01101111'
    note: Each group of 8 digits is one byte. In this word, every letter is one byte.
  - title: Text to binary
    input: 'Hi é'
    note: The letters H and i and the space take one byte each. The accented é takes two bytes in UTF-8.
options:
  - name: Direction
    description: Detect reads the input as binary if it has at least 7 digits and contains only 0, 1 and separators. Anything else is translated to binary.
  - name: Between bytes
    description: Puts a space or nothing between the bytes when translating to binary.
  - name: Invalid bytes
    description: Stops with an error, or shows the symbol � in place of each problem.
  - name: Update as you type
    description: The translation follows your typing up to 2 MB.
errorReference:
  - code: BYTES_INVALID_DIGIT
    description: 'A character other than 0, 1 or a separator was found while reading binary.'
  - code: BYTES_NO_DIGITS
    description: 'Binary to text was chosen, but the input has no digits.'
  - code: BYTES_INCOMPLETE_GROUP
    description: 'The length of a group of digits is not a multiple of 8.'
  - code: BYTES_INVALID_UTF8
    description: 'The bytes are complete but do not form valid UTF-8 text.'
  - code: BYTES_REPLACED
    description: 'Warning. Invalid bytes are shown as � because you chose to replace them.'
  - code: BYTES_SEVEN_BIT_GROUPS
    description: 'Warning. All groups have 7 digits and were read as ASCII.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character, which has no bytes in UTF-8.'
  - code: OUTPUT_TOO_LARGE
    description: 'The binary result would be larger than 200 MB.'
faq:
  - question: How do I read binary code by hand?
    answer: Split it into groups of 8. The places in a group are worth 128, 64, 32, 16, 8, 4, 2 and 1. Add the places that have a 1, then look the sum up in an ASCII table. 01000001 is 64 + 1 = 65, the letter A.
  - question: Does this convert numbers to binary?
    answer: No. It translates characters. The text "5" becomes 00110101, the code of the character 5, while the number five in binary is 101.
  - question: Why does an emoji become so long?
    answer: UTF-8 uses one byte for basic Latin letters and up to four for other characters. Most emoji need four bytes, which is 32 digits, and some combine several characters.
  - question: Is binary code a kind of encryption?
    answer: No. Anyone can translate it back. It is only another way to write the same bytes.
relatedGuideIds: [garbled-characters]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Binary from puzzles and old books

Puzzles, geocaches and school exercises write binary in all sorts of ways. Spaces, commas, hyphens, line breaks and most other separators are fine, and so is no separator at all. You can leave a `0b` prefix in.

Groups of 7 digits are read as 7-bit ASCII, which older material often uses. Groups of 4 are refused, because they could be halves of a byte or shortened numbers.

## Capital letters in binary

| Letter | Code | Letter | Code |
| --- | --- | --- | --- |
| A | `01000001` | N | `01001110` |
| B | `01000010` | O | `01001111` |
| C | `01000011` | P | `01010000` |
| D | `01000100` | Q | `01010001` |
| E | `01000101` | R | `01010010` |
| F | `01000110` | S | `01010011` |
| G | `01000111` | T | `01010100` |
| H | `01001000` | U | `01010101` |
| I | `01001001` | V | `01010110` |
| J | `01001010` | W | `01010111` |
| K | `01001011` | X | `01011000` |
| L | `01001100` | Y | `01011001` |
| M | `01001101` | Z | `01011010` |

A small letter has the same code as its capital except for the third digit from the left: `A` is `01000001` and `a` is `01100001`. A space is `00100000`.

## Binary translation troubleshooting

**A group has the wrong length.** A digit probably got lost when copying. The message points to the first incomplete group.

**The result is unreadable.** The binary may start in the middle of a byte, or it isn't text at all but a file or a list of numbers.

**Binary was translated to more binary.** Another character is hidden in the input, so Detect took it for text. Choose **Binary to text** to see where it is.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The input can be up to `25 MB`. Binary takes 9 times the space of the text, though, so plain English reaches the `200 MB` output limit at about `22 MB`. Input above `128 KiB` is translated in the background, where you can cancel it and where it stops after `2 min`. Your text is not sent to our servers.
