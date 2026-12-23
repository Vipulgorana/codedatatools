---
definition: Translate text into the zeros and ones that computers store, or read binary code back as text. Binary Translator uses UTF-8, so accents, other scripts and emoji work in both directions, and it detects which way to translate.
steps:
  - Type or paste text or binary into Input text or binary, or click Sample.
  - Keep Direction on Detect, or choose Binary to text or Text to binary.
  - Click Translate or press Ctrl/⌘+Enter.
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
  - name: Bytes that are not UTF-8
    description: Stops with an error, or shows the symbol � in place of each problem.
  - name: Auto-process on input
    description: Off on first visit. When it is on, the translation follows your typing up to 512 KiB.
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
    description: 'The text contains half of a surrogate pair, which has no UTF-8 form.'
  - code: OUTPUT_TOO_LARGE
    description: 'The binary result would be larger than 20 MiB.'
faq:
  - question: How do I read binary code by hand?
    answer: Split it into groups of 8. The places in a group are worth 128, 64, 32, 16, 8, 4, 2 and 1. Add the places that have a 1, then look the sum up in an ASCII table. 01000001 is 64 + 1 = 65, the letter A.
  - question: Does this convert numbers to binary?
    answer: No. It translates characters. The text "5" becomes 00110101, the code of the character 5, while the number five in binary is 101.
  - question: Why does an emoji become so long?
    answer: UTF-8 uses one byte for basic Latin letters and up to four for other characters. Most emoji need four bytes, which is 32 digits, and some combine several characters.
  - question: Is binary code a kind of encryption?
    answer: No. Anyone can translate it back. It is only another way to write the same bytes.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
---

## Common use cases

- Solving a puzzle, a geocache or a school exercise that contains binary code.
- Showing how characters are stored when you teach or learn about encodings.
- Checking the exact bytes of a character that looks wrong in a program.

## Accepted ways to write binary

Bytes may be separated by spaces, line breaks, commas, colons, semicolons, hyphens, underscores or vertical bars, or by nothing at all. A `0b` prefix is allowed. If every group has 7 digits, the text is read as 7-bit ASCII. Groups of 4 digits are rejected, because it is unclear whether they are halves of a byte or shortened numbers.

## Common errors and troubleshooting

- **A group has the wrong length:** A digit was probably lost when copying. The message points to the first incomplete group.
- **The result is unreadable:** The binary may hold a file or numbers instead of text, or it may start in the middle of a byte.
- **Binary was translated to more binary:** Another character is hidden in the input, so Detect treated it as text. Choose **Binary to text** to see where it is.

## Limits and resource protection

- Input up to `10 MiB` is accepted. Text to binary makes the text 9 times larger, so the `20 MiB` output limit is reached at about `2.2 MiB` of plain English text.
- Input above `128 KiB` is handled in a Web Worker with **Cancel** and a `30 s` timeout.
