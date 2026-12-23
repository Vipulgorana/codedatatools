---
definition: Read hexadecimal bytes as text, or write text as hex. Hex to Text accepts the formats that debuggers, packet captures and source code use, decodes them as UTF-8 and names the exact place of a wrong digit or byte.
steps:
  - Paste hex into Input hex or text, upload a text file, or click Sample.
  - Keep Direction on Hex to text, or choose Text to hex for the reverse.
  - Click Convert or press Ctrl/⌘+Enter.
  - Copy or download the result.
examples:
  - title: Hex bytes separated by spaces
    input: '48 65 6C 6C 6F'
    note: Two hex digits are one byte. The letter case of the digits does not matter.
  - title: Bytes copied from source code
    input: '0x5A, 0x6F, 0xC3, 0xAB'
    note: Prefixes and commas are skipped. The last two bytes together are the letter ë.
options:
  - name: Direction
    description: Hex to text or Text to hex. It is not detected, because words such as "face" are also valid hex.
  - name: Between bytes
    description: Writes a space or nothing between bytes in Text to hex.
  - name: Uppercase hex digits
    description: Writes A to F instead of a to f in Text to hex.
  - name: Bytes that are not UTF-8
    description: Reports the first invalid byte as an error, or continues and marks invalid bytes with �.
  - name: Auto-process on input
    description: Off on first visit. When it is on, edits up to 512 KiB are converted as you type.
errorReference:
  - code: BYTES_INVALID_DIGIT
    description: 'A character is not 0 to 9, A to F, a separator or a prefix.'
  - code: BYTES_NO_DIGITS
    description: 'The input consists of separators or prefixes only.'
  - code: BYTES_INCOMPLETE_GROUP
    description: 'A group has an odd number of digits, so one byte is incomplete.'
  - code: BYTES_INVALID_UTF8
    description: 'A byte cannot appear at this position in UTF-8 text.'
  - code: BYTES_REPLACED
    description: 'Warning. The result contains � where bytes were not valid UTF-8.'
  - code: INPUT_INVALID_UNICODE
    description: 'Text to hex only: the text contains an unpaired UTF-16 surrogate.'
  - code: OUTPUT_TOO_LARGE
    description: 'The hex result would be larger than 20 MiB.'
faq:
  - question: What is the difference between hex to text and hex to ASCII?
    answer: For the bytes 00 to 7F there is none, because UTF-8 and ASCII are the same there. ASCII has no meaning for higher bytes, and this tool reads them as UTF-8.
  - question: Can I convert a hex number to decimal here?
    answer: No. The digits are treated as bytes of text. The hex number 41 is 65 in decimal, but as text it is the letter A.
  - question: Why do I see an error for text from an old Windows program?
    answer: It may use a one-byte encoding such as Windows-1252, where é is the single byte E9. In UTF-8 that byte must be followed by others. Replacing invalid bytes shows the rest of the text.
  - question: Should I use hex or Base64 to send binary data as text?
    answer: Base64 is shorter, with 4 characters for every 3 bytes. Hex needs 6 without separators, but people can read and compare it byte by byte.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
---

## Common use cases

- Reading a value from a packet capture, a debugger or a `BLOB` column.
- Decoding `\x48\x69` escapes from a log file or script.
- Finding hidden characters. A no-break space in UTF-8 is `c2 a0`, and a zero-width space is `e2 80 8b`.

## Accepted ways to write hex

Bytes can follow each other directly or be separated by spaces, line breaks, commas, colons, semicolons, hyphens, underscores or vertical bars. The prefixes `0x` and `\x` are skipped. Offsets and the text column of a hex dump are not removed, so copy only the hex part.

## Common errors and troubleshooting

- **A group has 1 digit:** Some programs drop a leading zero. Write `0A` instead of `A`.
- **The first byte is not valid UTF-8:** Data that starts with `89 50 4E 47` or `FF D8 FF` is an image, not text.
- **Every second character is empty:** The data is probably UTF-16, which stores Latin letters with an extra `00` byte.
- **`%48%69` is rejected:** That is percent-encoding. Use URL Decoder.

## Limits and resource protection

- Input is limited to `10 MiB`, and the result of Text to hex to `20 MiB`.
- A Web Worker does the work above `128 KiB`. You can press **Cancel**, and it stops after `30 s`.
